// Membuka semua halaman lewat server sungguhan untuk setiap peran. Jalankan `npm run build` lebih dulu.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';
import { tambah, ubah } from '../lib/db.js';
import { hariIni } from '../lib/tanggal.js';
import { bersihkan, buatAdmin, buatPengguna, dompet, isian, kategori, sebagai, siapkan, tambahAnggota } from './bantu.js';
import { simpanTransaksi } from '../lib/transaksi.js';

const ALAMAT = 'http://127.0.0.1:3211';
let server;

before(async () => {
    await siapkan();
    server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '3211', '-H', '127.0.0.1'], { env: { ...process.env, NODE_ENV: 'production' }, stdio: 'ignore' });
    for (let i = 0; i < 60; i++) {
        if (await fetch(`${ALAMAT}/privasi`).then((r) => r.ok, () => false)) return;
        await new Promise((lanjut) => setTimeout(lanjut, 250));
    }
    throw new Error('Server tidak menyala. Sudah menjalankan npm run build?');
});
after(async () => {
    server.kill();
    await bersihkan();
});

/** Status halaman, atau tujuan jika dialihkan. */
async function buka(jalur) {
    const jawaban = await fetch(ALAMAT + jalur, { redirect: 'manual', headers: { cookie: `sesi=${cookieTest.get('sesi') ?? ''}` } });
    const tujuan = jawaban.headers.get('location');

    return { hasil: tujuan ? new URL(tujuan, ALAMAT).pathname : jawaban.status, isi: await jawaban.text() };
}

async function isiKeluarga() {
    const admin = await buatAdmin();
    const milik = { keluarga_id: admin.keluarga_id };
    const kat = (await kategori(admin)).id;
    const t = await simpanTransaksi(admin, { ...(await isian(admin)), jumlah: 1000, catatan: 'Rahasia' });
    const target = await tambah('target_tabungan', { ...milik, nama: 'Liburan', nilai_target: 1000, tenggat: hariIni() });
    const tagihan = await tambah('tagihan', { ...milik, nama: 'Listrik', jumlah: 1000, jatuh_tempo: hariIni(), hari_tempo: 1, berulang: 1, kategori_id: kat });
    const utang = await tambah('utang', { ...milik, pihak: 'Bank', jenis: 'utang', pokok: 1000, jatuh_tempo: hariIni(), sisa_cicilan: 2, satuan_cicilan: 'bulan' });

    return {
        admin, tagihan,
        semuaPeran: [`/transaksi/${t}/edit`, `/tabungan/${target}/setor`],
        bukanAnak: [`/tabungan/${target}/edit`, `/tagihan/${tagihan}/bayar`, `/utang/${utang}/bayar`],
        khususAdmin: [`/kategori/${kat}/edit`, `/tagihan/${tagihan}/edit`, `/utang/${utang}/edit`, `/keluarga/anggota/${admin.id}`, `/dompet/${(await dompet(admin)).id}/edit`],
    };
}
const UMUM = ['/dasbor', '/transaksi', '/transaksi?cari=x&bulan=2026-01&jenis=masuk&halaman=2', '/transaksi/create', '/transaksi/sampah', '/transaksi/csv', '/tabungan', '/keluarga', '/notifikasi', '/akun', '/akun/ekspor', '/verifikasi-email', '/privasi'];
const BUKAN_ANAK = ['/anggaran', '/tagihan', '/tabungan/create'];
const ADMIN = ['/kategori/create', '/tagihan/create', '/utang/create', '/dompet/create', '/keluarga/undang'];

test('setiap peran hanya bisa membuka halamannya', async () => {
    const k = await isiKeluarga();
    const peran = { admin: k.admin, anggota: await tambahAnggota(k.admin, 'anggota'), anak: await tambahAnggota(k.admin, 'anak') };
    for (const [nama, orang] of Object.entries(peran)) {
        await sebagai(orang);
        const harap = async (daftar, boleh) => Promise.all(daftar.map(async (url) => assert.equal((await buka(url)).hasil, boleh ? 200 : '/tidak-diizinkan', `${nama} ${url}`)));
        await harap(UMUM, true);
        await harap([...BUKAN_ANAK, ...k.bukanAnak], nama !== 'anak');
        await harap([...ADMIN, ...k.khususAdmin], nama === 'admin');
        await harap([k.semuaPeran[0]], nama === 'admin'); // catatan milik admin
        await harap([k.semuaPeran[1]], true);
    }
    const { isi } = await buka('/dasbor'); // masih sebagai anak
    for (const teks of ['Tunai', 'Tagihan terdekat', 'Rahasia', 'Admin keluarga']) assert.ok(!isi.includes(teks), teks);
});

test('halaman milik keluarga lain tidak ditemukan', async () => {
    const korban = await isiKeluarga();
    await sebagai(await buatAdmin());
    for (const url of [...korban.semuaPeran, ...korban.bukanAnak, ...korban.khususAdmin]) {
        const { hasil, isi } = await buka(url);
        assert.equal(hasil, 404, url);
        assert.ok(!isi.includes('Rahasia'));
    }
    for (const url of ['/transaksi', '/transaksi/csv', '/dasbor']) assert.ok(!(await buka(url)).isi.includes('Rahasia'));
});

test('tanpa masuk diarahkan ke halaman masuk, tanpa keluarga ke halaman buat keluarga', async () => {
    cookieTest.clear();
    for (const url of ['/', ...UMUM.filter((u) => u !== '/privasi'), ...BUKAN_ANAK, ...ADMIN, '/keluarga/buat']) assert.equal((await buka(url)).hasil, url === '/' ? '/dasbor' : '/masuk', url);
    for (const url of ['/masuk', '/daftar', '/lupa-sandi', '/reset-sandi?id=1', '/privasi']) assert.equal((await buka(url)).hasil, 200, url);
    assert.equal((await buka('/undangan/1?ttd=palsu')).hasil, '/tidak-diizinkan');
    const hilang = await buka('/tidak-ada');
    assert.equal(hilang.hasil, 404);
    assert.ok(hilang.isi.includes('Halaman atau datanya tidak ada.'));

    await sebagai({ pengguna: await buatPengguna() });
    assert.equal((await buka('/dasbor')).hasil, '/keluarga/buat');
});

test('dasbor menunjukkan tagihan yang mendesak', async () => {
    const { admin, tagihan } = await isiKeluarga();
    await sebagai(admin);
    assert.match((await buka('/dasbor')).isi, /1(<!-- -->)? tagihan perlu segera dibayar/);
    await ubah('tagihan', tagihan, { jatuh_tempo: '2999-01-01' });
    assert.doesNotMatch((await buka('/dasbor')).isi, /perlu segera dibayar/);
});

test('keluarga baru: pesan kosong sesuai, transfer dan setoran hanya ditawarkan jika bisa dipakai', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    assert.ok((await buka('/transaksi')).isi.includes('Belum ada transaksi.'));
    assert.ok((await buka('/transaksi?cari=x')).isi.includes('Tidak ada yang cocok.'));
    const ditawarkan = async (jenis) => (await buka(`/transaksi/create?jenis=${jenis}`)).isi.includes(`value="${jenis}"`);
    assert.ok(!(await buka('/dasbor')).isi.includes('jenis=transfer'));
    assert.equal(await ditawarkan('transfer'), false);
    assert.equal(await ditawarkan('setor'), false);

    await tambah('dompet', { keluarga_id: admin.keluarga_id, nama: 'Bank', jenis: 'rekening', saldo_awal: 0 });
    await tambah('target_tabungan', { keluarga_id: admin.keluarga_id, nama: 'Liburan', nilai_target: 1000, tenggat: hariIni() });
    assert.ok((await buka('/dasbor')).isi.includes('jenis=transfer'));
    assert.equal(await ditawarkan('transfer'), true);
    assert.equal(await ditawarkan('setor'), true);
});
