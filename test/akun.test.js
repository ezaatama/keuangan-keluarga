import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import { daftar, hapusAkun, keluar, kirimUlangVerifikasi, lupaSandi, masuk, resetSandi } from '../aksi/akun.js';
import { buatKeluarga, terimaUndangan, undang } from '../aksi/keluarga.js';
import { simpanTransaksi } from '../aksi/transaksi.js';
import { daftarTransaksi } from '../lib/data.js';
import { satu, ubah } from '../lib/db.js';
import { tautanUndangan, undanganBerlaku } from '../lib/keluarga.js';
import { bacaAnggota, bacaPengguna } from '../lib/sesi.js';
import { tandaTangani } from '../lib/tanda.js';
import { baris, bersihkan, buatAdmin, buatPengguna, isian, kirim, sebagai, semua, siapkan, tambahAnggota } from './bantu.js';

before(siapkan);
after(bersihkan);

const DAFTAR = { nama: 'Rina', email: 'Rina@Contoh.test', password: 'rahasia-123', password_confirmation: 'rahasia-123', setuju: '1' };
const tunggu = (detik) => mock.timers.setTime(Date.now() + detik * 1000);

test('daftar, membuat keluarga, lalu verifikasi email', async () => {
    assert.ok((await kirim(daftar, { ...DAFTAR, setuju: null })).salah.setuju);
    assert.ok((await kirim(daftar, { ...DAFTAR, password_confirmation: 'beda' })).salah.password);
    assert.equal((await kirim(daftar, DAFTAR)).ke, '/dasbor');
    const rina = await bacaPengguna();
    assert.equal(rina.email, 'rina@contoh.test');
    assert.equal(await bacaAnggota(), null);
    await kirim(buatKeluarga, { nama: 'Keluarga Rina' });
    assert.equal((await bacaAnggota()).nama_keluarga, 'Keluarga Rina');
    assert.ok((await kirim(daftar, DAFTAR)).salah.email, 'email ganda');

    // Belum verifikasi: belum boleh mengundang.
    assert.equal((await kirim(undang, { email: 'a@contoh.test', peran: 'anak' })).ke, '/verifikasi-email');
    const { GET } = await import('../app/verifikasi-email/cek/route.js');
    const buka = (ttd, sampai) => GET(new Request(`http://uji.test/?${new URLSearchParams({ id: rina.id, sampai, ttd })}`)).catch((k) => k.ke);
    const nanti = Date.now() + 1000, lewat = Date.now() - 1000;
    assert.equal(await buka('palsu', nanti), '/tidak-diizinkan');
    assert.equal(await buka(tandaTangani('verifikasi', rina.id, rina.email, lewat), lewat), '/tidak-diizinkan');
    assert.equal(await buka(tandaTangani('verifikasi', rina.id, rina.email, nanti), nanti), '/dasbor');
    assert.equal((await kirim(undang, { email: 'a@contoh.test', peran: 'anak' })).pesan, 'Undangan dikirim.');
    assert.equal((await kirim(kirimUlangVerifikasi)).pesan, 'Tautan verifikasi dikirim ulang.');
});

test('undangan membawa peran dan hanya untuk email yang dituju', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await kirim(undang, { email: 'dina@contoh.test', peran: 'anak' });
    const [undangan] = await semua('undangan', admin);
    const ttd = new URL(tautanUndangan(undangan), 'http://x').searchParams.get('ttd');
    assert.equal((await kirim(terimaUndangan, { ttd }, undangan.id)).ke, '/tidak-diizinkan'); // admin memakai undangan orang lain

    cookieTest.clear();
    const kembali = `/undangan/${undangan.id}?ttd=${ttd}`;
    assert.equal((await kirim(daftar, { ...DAFTAR, email: 'dina@contoh.test', ke: kembali })).ke, kembali);
    assert.equal((await kirim(terimaUndangan, { ttd: 'palsu' }, undangan.id)).ke, '/tidak-diizinkan');
    assert.equal((await kirim(terimaUndangan, { ttd }, undangan.id)).ke, '/dasbor');
    const anggota = await bacaAnggota();
    assert.deepEqual([anggota.peran, anggota.keluarga_id], ['anak', admin.keluarga_id]);
    assert.equal((await semua('undangan', admin)).length, 0);
});

test('undangan kedaluwarsa setelah 7 hari', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await kirim(undang, { email: 'eka@contoh.test', peran: 'anggota' });
    const [u] = await semua('undangan', admin);
    const ttd = new URL(tautanUndangan(u), 'http://x').searchParams.get('ttd');
    try {
        mock.timers.enable({ apis: ['Date'], now: Date.now() });
        tunggu(6 * 86400);
        assert.ok(await undanganBerlaku(u.id, ttd));
        tunggu(2 * 86400);
        assert.equal(await undanganBerlaku(u.id, ttd), null);
    } finally {
        mock.timers.reset();
    }
});

test('masuk dibatasi, akun nonaktif ditolak, dan tujuan ke situs lain diabaikan', async () => {
    const { id, email } = await buatPengguna();
    cookieTest.clear();
    await ubah('pengguna', id, { dinonaktifkan_pada: '2026-01-01 00:00:00' });
    assert.ok((await kirim(masuk, { email, password: 'password' })).salah.email);
    await ubah('pengguna', id, { dinonaktifkan_pada: null });
    for (const ke of ['//jahat.test', '/\\jahat.test', 'https://jahat.test']) {
        assert.equal((await kirim(masuk, { email, password: 'password', ke })).ke, '/dasbor');
    }
    await kirim(masuk, { email, password: 'salah' });
    await kirim(keluar);
    assert.equal(await bacaPengguna(), null);
    try {
        mock.timers.enable({ apis: ['Date'], now: Date.now() });
        assert.match((await kirim(masuk, { email, password: 'password' })).salah.email, /Terlalu banyak/);
        tunggu(61);
        assert.equal((await kirim(masuk, { email, password: 'password' })).ke, '/dasbor');
    } finally {
        mock.timers.reset();
    }
});

test('lupa kata sandi: tautan sekali pakai dan mengeluarkan semua perangkat', async () => {
    const { id, email } = await buatPengguna();
    const pesan = (await kirim(lupaSandi, { email })).pesan;
    assert.equal((await kirim(lupaSandi, { email: 'tidak-ada@contoh.test' })).pesan, pesan);

    await sebagai({ pengguna: { id } });
    const sampai = Date.now() + 1000;
    const ttd = tandaTangani('reset', id, sampai, (await baris('pengguna', id)).password);
    const baru = { id, sampai, ttd, password: 'sandi-baru-1', password_confirmation: 'sandi-baru-1' };
    assert.ok((await kirim(resetSandi, { ...baru, sampai: sampai + 1 })).salah.umum);
    assert.equal((await kirim(resetSandi, baru)).ke, '/masuk');
    assert.equal(await bacaPengguna(), null);
    assert.ok((await kirim(resetSandi, baru)).salah.umum, 'tautan yang sama tidak bisa dipakai lagi');
    assert.equal((await kirim(masuk, { email, password: 'sandi-baru-1' })).ke, '/dasbor');
});

test('unduh data dan hapus akun', async () => {
    const admin = await buatAdmin();
    const anggota = await tambahAnggota(admin, 'anggota');
    await sebagai(anggota);
    await kirim(simpanTransaksi, await isian(admin, { catatan: 'Catatan lama' }), null);
    const { GET } = await import('../app/akun/ekspor/route.js');
    assert.equal((await (await GET()).json()).transaksi_yang_saya_catat[0].catatan, 'Catatan lama');

    await sebagai(admin);
    assert.ok((await kirim(hapusAkun, { password: 'salah' })).salah.password);
    assert.match((await kirim(hapusAkun, { password: 'password' })).salah.umum, /satu-satunya admin/);

    await sebagai(anggota);
    assert.equal((await kirim(hapusAkun, { password: 'password' })).ke, '/masuk');
    assert.equal((await daftarTransaksi(admin)).isi[0].pencatat, 'Mantan anggota');

    // Orang terakhir: semua data keluarga ikut hilang.
    await sebagai(admin);
    assert.equal((await kirim(hapusAkun, { password: 'password' })).ke, '/masuk');
    assert.equal(await satu('SELECT id FROM keluarga WHERE id = ?', [admin.keluarga_id]), undefined);
    assert.equal((await semua('transaksi', admin)).length, 0);
});
