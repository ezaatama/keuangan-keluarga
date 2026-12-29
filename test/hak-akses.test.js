import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
// Pemisahan data antarkeluarga adalah syarat rilis. Jangan pernah menghapus test di file ini.
import * as anggaran from '../aksi/anggaran.js';
import * as keluarga from '../aksi/keluarga.js';
import * as tabungan from '../aksi/tabungan.js';
import * as tagihan from '../aksi/tagihan.js';
import * as transaksi from '../aksi/transaksi.js';
import { daftarTransaksi, dompetTersedia } from '../lib/data.js';
import { tambah } from '../lib/db.js';
import { bacaAnggota } from '../lib/sesi.js';
import { hariIni } from '../lib/tanggal.js';
import { baris, bersihkan, buatAdmin, dompet, isian, kategori, kirim, saldo, sebagai, semua, siapkan, tambahAnggota } from './bantu.js';

before(siapkan);
after(bersihkan);

test('data keluarga lain tidak bisa diubah, dihapus, atau dipakai', async () => {
    const korban = await buatAdmin();
    await sebagai(korban);
    await kirim(transaksi.simpanTransaksi, await isian(korban, { catatan: 'Rahasia' }), null);
    const [t] = await semua('transaksi', korban);
    const kat = (await kategori(korban)).id;
    const milik = { keluarga_id: korban.keluarga_id };
    const target = await tambah('target_tabungan', { ...milik, nama: 'T', nilai_target: 1000, tenggat: hariIni() });
    const tag = await tambah('tagihan', { ...milik, nama: 'T', jumlah: 1000, jatuh_tempo: hariIni(), hari_tempo: 1, berulang: 1, kategori_id: kat });
    const utang = await tambah('utang', { ...milik, pihak: 'U', jenis: 'utang', pokok: 1000, jatuh_tempo: hariIni() });
    const undangan = await tambah('undangan', { ...milik, email: 'x@contoh.test', peran: 'admin', kedaluwarsa: '2999-01-01 00:00:00' });

    const penyerang = await buatAdmin();
    await sebagai(penyerang);
    const data = { ...(await isian(penyerang)), nama: 'X', batas: '1', saldo_awal: '1', nilai_target: '1', tenggat: hariIni(), pihak: 'X', pokok: '1', jatuh_tempo: hariIni(), berulang: '1', peran: 'anak', periode_tagihan: hariIni() };
    for (const [aksi, id] of [
        [transaksi.simpanTransaksi, t.id], [transaksi.hapusTransaksi, t.id], [transaksi.pulihkanTransaksi, t.id],
        [keluarga.simpanDompet, (await dompet(korban)).id], [keluarga.hapusDompet, (await dompet(korban)).id],
        [keluarga.ubahPeran, korban.id], [keluarga.keluarkanAnggota, korban.id], [keluarga.batalkanUndangan, undangan],
        [anggaran.simpanKategori, kat], [anggaran.hapusKategori, kat], [anggaran.aktifkanKategori, kat],
        [tabungan.simpanTarget, target], [tabungan.hapusTarget, target], [tabungan.setor, target],
        [tagihan.simpanTagihan, tag], [tagihan.hapusTagihan, tag], [tagihan.bayarTagihan, tag],
        [tagihan.simpanUtang, utang], [tagihan.hapusUtang, utang], [tagihan.bayarUtang, utang],
    ]) assert.equal((await kirim(aksi, data, id)).ke, '404', `${aksi} ${id}`);

    // ID milik keluarga lain yang diselipkan ke formulir juga ditolak.
    for (const ganti of [{ dompet_id: (await dompet(korban)).id }, { kategori_id: kat }, { jenis: 'setor', target_id: target }]) {
        const { salah } = await kirim(transaksi.simpanTransaksi, await isian(penyerang, ganti), null);
        assert.ok(salah[Object.keys(ganti).at(-1)], JSON.stringify(ganti));
    }
    assert.ok((await kirim(tagihan.simpanTagihan, { ...data, kategori_id: kat }, null)).salah.kategori_id);

    // Memilih keluarga orang lain tidak berpengaruh.
    await kirim(keluarga.pilihKeluarga, { keluarga_id: korban.keluarga_id });
    assert.equal((await bacaAnggota()).keluarga_id, penyerang.keluarga_id);
    assert.equal((await daftarTransaksi(penyerang)).total, 0);
    assert.equal((await semua('transaksi', korban)).length, 1);
});

test('anak hanya melihat catatan sendiri dan dompet yang dibagikan', async () => {
    const admin = await buatAdmin();
    const anak = await tambahAnggota(admin, 'anak');
    await sebagai(admin);
    await kirim(transaksi.simpanTransaksi, await isian(admin, { catatan: 'Belanja orang tua' }), null);
    await kirim(keluarga.simpanDompet, { nama: 'Uang saku', jenis: 'tunai', saldo_awal: '50.000', anak: [anak.id, admin.id] }, null);

    await sebagai(anak);
    const [saku, ...lain] = await dompetTersedia(anak);
    assert.deepEqual([saku.nama, saku.saldo, lain.length], ['Uang saku', 50000, 0]);
    assert.equal((await daftarTransaksi(anak)).total, 0);
    for (const aksi of [
        keluarga.simpanDompet, keluarga.undang, keluarga.ubahPeran, anggaran.simpanKategori, tagihan.simpanTagihan, tagihan.bayarTagihan,
        tagihan.simpanUtang, tagihan.bayarUtang, tabungan.simpanTarget, tabungan.hapusTarget,
    ]) assert.equal((await kirim(aksi, {}, 1)).ke, '/tidak-diizinkan');

    const kirimAnak = async (ganti) => kirim(transaksi.simpanTransaksi, await isian(admin, ganti), null);
    assert.ok((await kirimAnak({})).salah.dompet_id);
    assert.ok((await kirimAnak({ dompet_id: saku.id, jenis: 'transfer', dompet_tujuan_id: (await dompet(admin)).id })).salah.jenis);
    assert.equal((await kirimAnak({ dompet_id: saku.id, jumlah: '20.000' })).ke, '/transaksi');
    assert.equal(await saldo(admin, saku.id), 30000);
    assert.equal((await daftarTransaksi(anak)).total, 1);
});

test('anggota hanya mengubah miliknya sendiri dan tidak bisa mengelola', async () => {
    const admin = await buatAdmin();
    const anggota = await tambahAnggota(admin, 'anggota');
    await sebagai(admin);
    await kirim(transaksi.simpanTransaksi, await isian(admin), null);
    const [milikAdmin] = await semua('transaksi', admin);

    await sebagai(anggota);
    assert.equal((await daftarTransaksi(anggota)).total, 1);
    for (const aksi of [transaksi.simpanTransaksi, transaksi.hapusTransaksi]) assert.equal((await kirim(aksi, await isian(admin), milikAdmin.id)).ke, '/tidak-diizinkan');
    for (const aksi of [anggaran.simpanKategori, tagihan.simpanTagihan, tagihan.simpanUtang, keluarga.ubahPeran, keluarga.keluarkanAnggota, keluarga.simpanDompet, keluarga.undang]) {
        assert.equal((await kirim(aksi, {}, 1)).ke, '/tidak-diizinkan');
    }
    await kirim(transaksi.simpanTransaksi, await isian(admin), null);
    const [, milikAnggota] = await semua('transaksi', admin);
    await sebagai(admin);
    assert.equal((await kirim(transaksi.hapusTransaksi, {}, milikAnggota.id)).pesan, 'Transaksi dihapus.');
});

test('keluarga selalu punya admin, dan yang dikeluarkan langsung kehilangan akses', async () => {
    const admin = await buatAdmin();
    const anggota = await tambahAnggota(admin, 'anggota');
    await sebagai(admin);
    assert.match((await kirim(keluarga.ubahPeran, { peran: 'anggota' }, admin.id)).salah.umum, /minimal satu admin/);
    assert.match((await kirim(keluarga.keluarkanAnggota, {}, admin.id)).salah.umum, /minimal satu admin/);
    assert.equal((await kirim(keluarga.ubahPeran, { peran: 'admin' }, anggota.id)).ke, '/keluarga');
    assert.equal((await kirim(keluarga.ubahPeran, { peran: 'anggota' }, admin.id)).ke, '/keluarga');

    await sebagai(anggota);
    await kirim(keluarga.keluarkanAnggota, {}, admin.id);
    await sebagai(admin);
    assert.equal((await kirim(transaksi.simpanTransaksi, await isian(admin), null)).ke, '/keluarga/buat');
    assert.ok((await baris('anggota_keluarga', admin.id)).deleted_at);
});

test('tanpa masuk, semua aksi ditolak', async () => {
    cookieTest.clear();
    for (const aksi of [transaksi.simpanTransaksi, tagihan.bayarTagihan, tabungan.setor, anggaran.hapusKategori, keluarga.simpanDompet, keluarga.terimaUndangan]) {
        assert.equal((await kirim(aksi, {}, 1)).ke, '/masuk');
    }
});
