import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import { bayarTagihan, bayarUtang, hapusTagihan, simpanTagihan, simpanUtang } from '../aksi/tagihan.js';
import { hapusTransaksi, pulihkanTransaksi } from '../aksi/transaksi.js';
import { tempoBerikutnya, teksSisaCicilan } from '../lib/cicilan.js';
import { tugasHarian } from '../lib/notifikasi.js';
import { hariIni, tambahBulan, tambahHari } from '../lib/tanggal.js';
import { sisaUtang } from '../lib/transaksi.js';
import { baris, bersihkan, buatAdmin, dompet, kategori, kirim, saldo, sebagai, semua, siapkan } from './bantu.js';

before(siapkan);
after(bersihkan);

async function buatTagihan(tempo, ganti = {}) {
    const admin = await buatAdmin();
    await sebagai(admin);
    const isian = { nama: 'Listrik', jumlah: '100.000', jatuh_tempo: tempo, berulang: '1', kategori_id: (await kategori(admin)).id, ...ganti };
    assert.equal((await kirim(simpanTagihan, isian, null)).ke, '/tagihan');
    const [{ id }] = await semua('tagihan', admin);
    const bayar = async (periode) => kirim(bayarTagihan, {
        jumlah: '100.000', dompet_id: (await dompet(admin)).id, tanggal: hariIni(), periode_tagihan: periode ?? (await baris('tagihan', id)).jatuh_tempo,
    }, id);
    const keadaan = async () => { const t = await baris('tagihan', id); return [t.jatuh_tempo, t.sisa_cicilan, Boolean(t.lunas_pada)]; };

    return { admin, isian, id, bayar, keadaan };
}

test('tagihan tanggal 31 maju sebulan dan kembali ke 31', async () => {
    const { admin, bayar, keadaan } = await buatTagihan('2026-01-31');
    await bayar();
    assert.deepEqual(await keadaan(), ['2026-02-28', null, false]);
    await bayar();
    assert.deepEqual(await keadaan(), ['2026-03-31', null, false]);
    assert.equal(await saldo(admin), 800000);
});

test('klik ganda tidak membayar dua kali', async () => {
    const { admin, bayar } = await buatTagihan('2026-01-10');
    const hasil = await Promise.all([bayar('2026-01-10'), bayar('2026-01-10')]);
    assert.equal(hasil.filter((h) => h.salah?.umum === 'Tagihan ini sudah dibayar.').length, 1);
    assert.equal((await semua('transaksi', admin)).length, 1);
});

test('hapus pembayaran mengembalikan jatuh tempo', async () => {
    const { admin, bayar, keadaan } = await buatTagihan('2026-01-10');
    await bayar();
    await bayar();
    const [pertama, kedua] = await semua('transaksi', admin);
    assert.ok((await kirim(hapusTransaksi, {}, pertama.id)).salah.umum);
    await kirim(hapusTransaksi, {}, kedua.id);
    assert.equal((await keadaan())[0], '2026-02-10');
    await kirim(pulihkanTransaksi, {}, kedua.id);
    assert.equal((await keadaan())[0], '2026-03-10');
});

test('tagihan sekali bayar menjadi lunas, dan catatannya tetap ada setelah tagihan dihapus', async () => {
    const { admin, id, bayar, keadaan } = await buatTagihan(hariIni(), { berulang: '0' });
    assert.equal((await bayar()).pesan, 'Tagihan lunas.');
    assert.equal((await keadaan())[2], true);
    await kirim(hapusTagihan, {}, id);
    assert.equal((await semua('transaksi', admin)).length, 1);
});

test('cicilan tagihan berkurang dan kembali saat dihapus', async () => {
    const { admin, isian, id, bayar, keadaan } = await buatTagihan('2026-01-31', { sisa_cicilan: '3', satuan_cicilan: 'bulan' });
    assert.match((await bayar()).pesan, /28 Februari 2026. Sisa cicilan 2 bulan./);
    await bayar();
    assert.deepEqual(await keadaan(), ['2026-03-31', 1, false]);
    assert.equal((await bayar()).pesan, 'Tagihan lunas.');
    assert.deepEqual(await keadaan(), ['2026-03-31', 0, true]);

    const terakhir = (await semua('transaksi', admin)).at(-1);
    await kirim(hapusTransaksi, {}, terakhir.id);
    assert.deepEqual(await keadaan(), ['2026-03-31', 1, false]);
    await kirim(pulihkanTransaksi, {}, terakhir.id);
    assert.deepEqual(await keadaan(), ['2026-03-31', 0, true]);

    // Tagihan sekali bayar tidak punya sisa cicilan.
    await kirim(simpanTagihan, { ...isian, berulang: '0', sisa_cicilan: '3', satuan_cicilan: 'bulan' }, id);
    assert.equal((await keadaan())[1], null);
});

async function buatUtang(ganti) {
    const admin = await buatAdmin();
    await sebagai(admin);
    const isian = { jenis: 'utang', pihak: 'Koperasi', pokok: '300.000', jatuh_tempo: '2026-01-31', ...ganti };
    const { salah } = await kirim(simpanUtang, isian, null);
    const id = (await semua('utang', admin))[0]?.id;
    const bayar = async (jumlah) => kirim(bayarUtang, { jumlah, dompet_id: (await dompet(admin)).id, tanggal: hariIni() }, id);
    const keadaan = async () => { const u = await baris('utang', id); return [u.jatuh_tempo, u.sisa_cicilan]; };

    return { admin, id, salah, isian, bayar, keadaan };
}

test('pembayaran mengurangi sisa utang dan tidak boleh berlebih', async () => {
    const { admin, id, isian, bayar } = await buatUtang();
    await bayar('200.000');
    assert.deepEqual([await saldo(admin), await sisaUtang(id)], [800000, 100000]);
    assert.match((await bayar('200.000')).salah.umum, /melebihi sisa utang sebesar Rp100.000/);
    assert.ok((await kirim(simpanUtang, { ...isian, pokok: '100.000' }, id)).salah.pokok, 'pokok tidak boleh di bawah yang sudah dibayar');
    assert.equal((await bayar('100.000')).pesan, 'Lunas.');

    const piutang = await buatUtang({ jenis: 'piutang' });
    await piutang.bayar('200.000');
    assert.equal(await saldo(piutang.admin), 1200000);
});

test('cicilan utang memajukan jatuh tempo dan kembali saat dihapus', async () => {
    assert.ok((await buatUtang({ sisa_cicilan: '0', satuan_cicilan: 'bulan' })).salah.sisa_cicilan);
    const { admin, bayar, keadaan } = await buatUtang({ sisa_cicilan: '3', satuan_cicilan: 'bulan' });
    assert.equal((await bayar('100.000')).pesan, 'Pembayaran tersimpan. Sisa cicilan 2 bulan.');
    assert.deepEqual(await keadaan(), ['2026-02-28', 2]);
    await bayar('100.000');
    assert.deepEqual(await keadaan(), ['2026-03-31', 1]);

    const [pertama, kedua] = await semua('transaksi', admin);
    assert.ok((await kirim(hapusTransaksi, {}, pertama.id)).salah.umum);
    await kirim(hapusTransaksi, {}, kedua.id);
    assert.deepEqual(await keadaan(), ['2026-02-28', 2]);
    await kirim(pulihkanTransaksi, {}, kedua.id);
    assert.deepEqual(await keadaan(), ['2026-03-31', 1]);
    assert.equal((await bayar('100.000')).pesan, 'Lunas.');
    assert.deepEqual(await keadaan(), ['2026-03-31', 0]);
});

test('satuan tahun dan hari', async () => {
    const tahun = await buatUtang({ sisa_cicilan: '2', satuan_cicilan: 'tahun' });
    const hari = await buatUtang({ sisa_cicilan: '10', satuan_cicilan: 'hari' });
    assert.deepEqual([(await tahun.keadaan())[1], teksSisaCicilan(await baris('utang', tahun.id))], [24, '2 tahun']);
    assert.deepEqual([tempoBerikutnya(await baris('utang', hari.id)), teksSisaCicilan(await baris('utang', hari.id))], ['2026-02-01', '10 hari']);
});

test('pengingat dikirim sekali mulai tiga hari sebelumnya', async () => {
    const { admin } = await buatTagihan(tambahHari(hariIni(), 4));
    await kirim(simpanUtang, { jenis: 'utang', pihak: 'Bank', pokok: '50.000', jatuh_tempo: tambahBulan(hariIni(), 2) }, null);
    await tugasHarian();
    assert.equal((await semua('notifikasi', admin)).length, 0);
    try {
        mock.timers.enable({ apis: ['Date'], now: Date.now() + 86400_000 });
        await tugasHarian();
        await tugasHarian();
        const pesan = await semua('notifikasi', admin);
        assert.equal(pesan.length, 1);
        assert.match(pesan[0].isi, /^Tagihan Listrik sebesar Rp100.000 jatuh tempo/);
    } finally {
        mock.timers.reset();
    }
});
