// npm run db:contoh: mengisi satu keluarga contoh untuk mencoba di komputer sendiri.
// Akun: budi@contoh.test (admin), sari@contoh.test (anggota), dita@contoh.test (anak). Kata sandi: password
import bcrypt from 'bcryptjs';
import { ambilPool, q, satu, sekarang, tambah } from '../lib/db.js';
import { buatKeluargaBaru } from '../lib/keluarga.js';
import { bulanIni, hariIni, tambahBulan, tambahHari } from '../lib/tanggal.js';
import { simpanTransaksi } from '../lib/transaksi.js';

// Kata sandinya diketahui umum, jadi tidak boleh masuk ke database yang bisa dibuka orang lain.
if (!['127.0.0.1', 'localhost'].includes(process.env.DB_HOST)) throw new Error('Data contoh hanya boleh diisi di database komputer sendiri.');
if (await satu("SELECT id FROM pengguna WHERE email = 'budi@contoh.test'")) throw new Error('Data contoh sudah ada.');

const password = await bcrypt.hash('password', 10);
const orang = {};
for (const nama of ['Budi', 'Sari', 'Dita']) {
    orang[nama] = await tambah('pengguna', { nama, email: `${nama.toLowerCase()}@contoh.test`, password, email_verified_at: sekarang() });
}
const keluarga_id = await buatKeluargaBaru('Keluarga Pratama', orang.Budi);
const anggota = {
    budi: await satu('SELECT * FROM anggota_keluarga WHERE keluarga_id = ?', [keluarga_id]),
    sari: { keluarga_id, id: await tambah('anggota_keluarga', { keluarga_id, pengguna_id: orang.Sari, peran: 'anggota' }) },
    dita: { keluarga_id, id: await tambah('anggota_keluarga', { keluarga_id, pengguna_id: orang.Dita, peran: 'anak' }) },
};

await q('UPDATE dompet SET saldo_awal = 350000 WHERE keluarga_id = ?', [keluarga_id]);
const dompet = {
    tunai: (await satu('SELECT id FROM dompet WHERE keluarga_id = ?', [keluarga_id])).id,
    rek: await tambah('dompet', { keluarga_id, nama: 'Rekening bersama', jenis: 'rekening', saldo_awal: 4200000 }),
    ew: await tambah('dompet', { keluarga_id, nama: 'E-wallet', jenis: 'ewallet', saldo_awal: 200000 }),
    saku: await tambah('dompet', { keluarga_id, nama: 'Uang saku Dita', jenis: 'tunai', saldo_awal: 60000 }),
};
await q('INSERT INTO dompet_anak (dompet_id, anggota_id) VALUES (?, ?)', [dompet.saku, anggota.dita.id]);

const kategori = Object.fromEntries((await q('SELECT id, nama FROM kategori WHERE keluarga_id = ?', [keluarga_id])).map((k) => [k.nama, k.id]));
const batas = { 'Belanja dapur': 3000000, Sekolah: 1500000, Transportasi: 1000000, 'Listrik, air, internet': 900000, Hiburan: 500000 };
const bulanAwal = tambahBulan(`${bulanIni()}-01`, -2);
for (const [nama, jumlah] of Object.entries(batas)) await tambah('anggaran', { keluarga_id, kategori_id: kategori[nama], bulan: bulanAwal.slice(0, 7), batas: jumlah });

const nanti = (hari) => tambahHari(hariIni(), hari);
const buatTarget = (nama, nilai_target, hari) => tambah('target_tabungan', { keluarga_id, nama, nilai_target, tenggat: nanti(hari) });
const darurat = await buatTarget('Dana darurat', 20000000, 420);
const libur = await buatTarget('Liburan ke Yogyakarta', 6000000, 150);
const sepeda = await buatTarget('Sepeda Dita', 1200000, 240);

for (const [nama, jumlah, hari, berulang, namaKategori] of [
    ['Listrik', 430000, 2, 1, 'Listrik, air, internet'], ['Internet rumah', 350000, 6, 1, 'Listrik, air, internet'], ['Pajak motor', 275000, 16, 0, 'Transportasi'],
]) await tambah('tagihan', { keluarga_id, nama, jumlah, jatuh_tempo: nanti(hari), hari_tempo: Number(nanti(hari).slice(8)), berulang, kategori_id: kategori[namaKategori] });

const motor = await tambah('utang', { keluarga_id, pihak: 'Koperasi, cicilan motor', jenis: 'utang', pokok: 6000000, jatuh_tempo: nanti(9), hari_tempo: Number(nanti(9).slice(8)), sisa_cicilan: 9, satuan_cicilan: 'bulan' });
const andi = await tambah('utang', { keluarga_id, pihak: 'Andi', jenis: 'piutang', pokok: 1000000, jatuh_tempo: nanti(60) });

// Transaksi tiga bulan terakhir: [tanggal, pencatat, jenis, jumlah, dompet, catatan, kolom tambahan]
const kat = (nama) => ({ kategori_id: kategori[nama] });
const POLA_BULANAN = [
    [1, 'budi', 'masuk', 8500000, 'rek', 'Gaji Budi', kat('Gaji')],
    [1, 'sari', 'masuk', 6000000, 'rek', 'Gaji Sari', kat('Gaji')],
    [2, 'budi', 'transfer', 1600000, 'rek', 'Tarik tunai', { dompet_tujuan_id: dompet.tunai }],
    [2, 'sari', 'transfer', 900000, 'rek', 'Isi saldo', { dompet_tujuan_id: dompet.ew }],
    [2, 'budi', 'transfer', 300000, 'rek', 'Uang saku Dita', { dompet_tujuan_id: dompet.saku }],
    [3, 'sari', 'keluar', 780000, 'rek', 'Belanja mingguan', kat('Belanja dapur')],
    [4, 'sari', 'keluar', 1200000, 'rek', 'SPP Dita', kat('Sekolah')],
    [5, 'budi', 'setor', 1000000, 'rek', 'Dana darurat', { target_id: darurat }],
    [6, 'budi', 'keluar', 250000, 'ew', 'Bensin', kat('Transportasi')],
    [7, 'dita', 'keluar', 35000, 'saku', 'Alat tulis', kat('Jajan anak')],
    [9, 'sari', 'keluar', 640000, 'tunai', 'Pasar dan beras', kat('Belanja dapur')],
    [10, 'sari', 'setor', 750000, 'rek', 'Liburan', { target_id: libur }],
    [11, 'budi', 'keluar', 285000, 'ew', 'Makan malam bersama', kat('Hiburan')],
    [12, 'budi', 'keluar', 500000, 'rek', 'Cicilan motor', { ...kat('Cicilan utang'), utang_id: motor }],
    [13, 'dita', 'keluar', 45000, 'saku', 'Jajan dan pulsa', kat('Jajan anak')],
    [15, 'sari', 'keluar', 610000, 'tunai', 'Belanja mingguan', kat('Belanja dapur')],
    [16, 'sari', 'keluar', 180000, 'ew', 'Servis motor', kat('Transportasi')],
    [18, 'sari', 'keluar', 160000, 'ew', 'Tiket bioskop', kat('Hiburan')],
    [19, 'dita', 'setor', 50000, 'saku', 'Tabungan sepeda', { target_id: sepeda }],
    [20, 'budi', 'masuk', 200000, 'rek', 'Pinjaman Andi kembali', { ...kat('Pelunasan piutang'), utang_id: andi }],
    [21, 'sari', 'keluar', 590000, 'rek', 'Belanja mingguan', kat('Belanja dapur')],
];
for (const bulan of [0, 1, 2]) {
    for (const [hari, siapa, jenis, jumlah, namaDompet, catatan, tambahan] of POLA_BULANAN) {
        const tanggal = tambahHari(tambahBulan(bulanAwal, bulan), hari - 1);
        if (tanggal > hariIni()) continue;
        await simpanTransaksi(anggota[siapa], { jenis, jumlah, tanggal, dompet_id: dompet[namaDompet], catatan, ...tambahan });
    }
}
console.log('Keluarga contoh dibuat. Akunnya tertulis di bagian atas skrip/contoh.js.');
await ambilPool().end();
