import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import { hapusKategori, simpanKategori } from '../aksi/anggaran.js';
import { simpanDompet } from '../aksi/keluarga.js';
import { setor, simpanTarget } from '../aksi/tabungan.js';
import { hapusTransaksi, pulihkanTransaksi, simpanTransaksi } from '../aksi/transaksi.js';
import { arusBulanIni, daftarTransaksi, pengeluaranPerKategori } from '../lib/data.js';
import { batasPerKategori, saldoHarian, saldoPerDompet, terpakaiPerKategori } from '../lib/hitung.js';
import { tugasHarian } from '../lib/notifikasi.js';
import { bulanIni, hariIni, tambahBulan, tambahHari } from '../lib/tanggal.js';
import { baris, bersihkan, buatAdmin, dompet, isian, kategori, kirim, saldo, sebagai, semua, siapkan, tambahAnggota } from './bantu.js';

before(siapkan);
after(bersihkan);

const catat = async (admin, ganti) => kirim(simpanTransaksi, await isian(admin, ganti), null);

test('saldo dihitung dari semua jenis transaksi', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await kirim(simpanDompet, { nama: 'Bank', jenis: 'rekening', saldo_awal: '0' }, null);
    await kirim(simpanTarget, { nama: 'Darurat', nilai_target: '100.000', tenggat: tambahBulan(hariIni(), 12) }, null);
    const [, bank] = await semua('dompet', admin);
    const [target] = await semua('target_tabungan', admin);

    await catat(admin, { jenis: 'masuk', jumlah: '500.000', kategori_id: (await kategori(admin, 'Gaji')).id });
    await catat(admin, { jumlah: '200.000' });
    await catat(admin, { jenis: 'transfer', jumlah: '300.000', dompet_tujuan_id: bank.id });
    assert.equal((await kirim(setor, { jumlah: '100.000', dompet_id: bank.id, tanggal: hariIni() }, target.id)).pesan, 'Target Darurat tercapai!');

    assert.equal(await saldo(admin), 1000000); // 1jt + 500rb - 200rb - 300rb
    assert.equal(await saldo(admin, bank.id), 200000); // 300rb - 100rb
    // Setoran tidak dihitung sebagai pengeluaran.
    assert.deepEqual(Object.values(await terpakaiPerKategori(admin.keluarga_id, bulanIni())), [200000]);
});

test('grafik mengikuti tanggal transaksi', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await catat(admin, { tanggal: tambahHari(hariIni(), -10) });
    const hari = (await saldoHarian(admin.keluarga_id, [(await dompet(admin)).id], await saldoPerDompet(admin.keluarga_id))).map((h) => h.saldo);
    assert.deepEqual([hari.length, hari[48], hari[49], hari[59]], [60, 1000000, 900000, 900000]);
});

test('isian yang salah ditolak', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    for (const [ganti, nama] of [
        [{ jumlah: '0' }, 'jumlah'], [{ jumlah: '-5.000' }, 'jumlah'], [{ jumlah: '10,5' }, 'jumlah'], [{ jumlah: '9999999999999' }, 'jumlah'],
        [{ tanggal: '2999-01-01' }, 'tanggal'], [{ tanggal: '2026-02-30' }, 'tanggal'], [{ kategori_id: null }, 'kategori_id'],
        [{ jenis: 'transfer' }, 'dompet_tujuan_id'], [{ jenis: 'transfer', dompet_tujuan_id: (await dompet(admin)).id }, 'dompet_tujuan_id'],
        [{ jenis: 'curang' }, 'jenis'], [{ catatan: 'a'.repeat(256) }, 'catatan'], [{ jumlah: '1.000.001' }, 'umum'],
    ]) assert.ok((await catat(admin, ganti)).salah?.[nama], JSON.stringify(ganti));
    assert.equal((await semua('transaksi', admin)).length, 0);
});

test('ubah, hapus, dan pulihkan menjaga saldo', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    const gaji = (await kategori(admin, 'Gaji')).id;
    await catat(admin, { jenis: 'masuk', jumlah: '500.000', kategori_id: gaji });
    await catat(admin, { jumlah: '1.400.000' });
    const [masuk, keluar] = await semua('transaksi', admin);

    // Menghapus atau mengecilkan pemasukan yang uangnya sudah terpakai akan membuat saldo minus.
    assert.match((await kirim(hapusTransaksi, {}, masuk.id)).salah.umum, /tidak cukup/);
    assert.match((await kirim(simpanTransaksi, await isian(admin, { jenis: 'masuk', jumlah: '100.000', kategori_id: gaji }), masuk.id)).salah.umum, /kurang Rp300.000/);
    assert.equal(await saldo(admin), 100000);

    assert.equal((await kirim(hapusTransaksi, {}, keluar.id)).urungkan, keluar.id);
    assert.equal(await saldo(admin), 1500000);
    assert.equal((await daftarTransaksi(admin, { terhapus: true })).total, 1);
    await kirim(pulihkanTransaksi, {}, keluar.id);
    assert.equal(await saldo(admin), 100000);
});

test('dua orang tidak bisa memakai saldo yang sama bersamaan', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    const { simpanTransaksi: simpan } = await import('../lib/transaksi.js');
    const data = { ...(await isian(admin)), jumlah: 700000 };
    const hasil = await Promise.allSettled([simpan(admin, data), simpan(admin, data)]);
    assert.deepEqual(hasil.map((h) => h.status).sort(), ['fulfilled', 'rejected']);
    assert.equal(await saldo(admin), 300000);
});

test('transaksi terhapus dibuang permanen setelah 30 hari', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await catat(admin);
    const [t] = await semua('transaksi', admin);
    await kirim(hapusTransaksi, {}, t.id);
    try {
        mock.timers.enable({ apis: ['Date'], now: Date.now() + 29 * 86400_000 });
        await tugasHarian();
        assert.ok(await baris('transaksi', t.id));
        mock.timers.setTime(Date.now() + 2 * 86400_000);
        await tugasHarian();
        assert.equal(await baris('transaksi', t.id), undefined);
    } finally {
        mock.timers.reset();
    }
});

test('peringatan anggaran dikirim sekali di 80 dan 100 persen', async () => {
    const admin = await buatAdmin();
    await tambahAnggota(admin, 'anak');
    const { id } = await kategori(admin);
    await sebagai(admin);
    await kirim(simpanKategori, { nama: 'Hiburan', batas: '100.000' }, id);
    for (const [jumlah, totalPesan] of [['79.000', 0], ['1.000', 1], ['5.000', 1], ['15.000', 2], ['10.000', 2]]) {
        const { pesan } = await catat(admin, { jumlah });
        assert.match(cookieTest.get('pesan'), /^[\w-]+$/); // teks "80%" tidak boleh masuk cookie apa adanya
        if (totalPesan) assert.match(pesan, /terpakai \d+%/);
        assert.equal((await semua('notifikasi', admin)).length, totalPesan, jumlah);
    }
    // Batas tetap berlaku bulan depan, tetapi pemakaiannya mulai dari nol.
    const bulanDepan = tambahBulan(`${bulanIni()}-01`, 1).slice(0, 7);
    assert.equal((await batasPerKategori(admin.keluarga_id, bulanDepan))[id], 100000);
    assert.deepEqual(await terpakaiPerKategori(admin.keluarga_id, bulanDepan), {});
});

test('kategori terpakai diarsipkan dan yang belum dihapus', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await catat(admin);
    const [t] = await semua('transaksi', admin);
    await kirim(hapusKategori, {}, (await kategori(admin)).id);
    await kirim(hapusKategori, {}, (await kategori(admin, 'Sekolah')).id);
    assert.ok((await kirim(hapusKategori, {}, (await kategori(admin, 'Cicilan utang')).id)).salah.umum);
    assert.equal((await kategori(admin)).diarsipkan, 1);
    assert.equal(await kategori(admin, 'Sekolah'), undefined);
    // Transaksi lama dengan kategori arsip tetap bisa diubah, tetapi tidak untuk catatan baru.
    assert.equal((await kirim(simpanTransaksi, await isian(admin, { jumlah: '5.000' }), t.id)).ke, '/transaksi');
    assert.ok((await catat(admin)).salah.kategori_id);
});

test('CSV mengikuti saringan dan aman dari rumus', async () => {
    const admin = await buatAdmin();
    await sebagai(admin);
    await catat(admin, { catatan: '=HYPERLINK("x")' });
    await catat(admin, { catatan: 'Lama', tanggal: tambahBulan(hariIni(), -2) });
    const { GET } = await import('../app/transaksi/csv/route.js');
    const csv = await (await GET(new Request(`http://uji.test/transaksi/csv?bulan=${bulanIni()}`))).text();
    assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
    assert.ok(!csv.includes('Lama'));
    assert.equal((await daftarTransaksi(admin, { saringan: { cari: 'hibur' } })).total, 2);
});

test('ringkasan dasbor: anak hanya mendapat angkanya sendiri, dan jumlah berjalan sampai hari ini', async () => {
    const admin = await buatAdmin();
    const anak = await tambahAnggota(admin, 'anak');
    await sebagai(admin);
    await catat(admin, { jumlah: '2.000' });
    assert.deepEqual((await pengeluaranPerKategori(admin)).map((k) => k.total), [2000]);
    assert.deepEqual(await pengeluaranPerKategori(anak), []);
    const { keluar } = await arusBulanIni(admin);
    assert.deepEqual([keluar.total, keluar.lalu, keluar.harian.length], [2000, 0, Number(hariIni().slice(8))]);
    assert.equal((await arusBulanIni(anak)).keluar.total, 0);
});
