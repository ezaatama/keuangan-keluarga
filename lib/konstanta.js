export const PERAN = { admin: 'Admin keluarga', anggota: 'Anggota', anak: 'Anak' };
export const JENIS_DOMPET = { tunai: 'Tunai', rekening: 'Rekening', ewallet: 'E-wallet' };
export const JENIS_UTANG = { utang: 'Kita berutang', piutang: 'Orang lain berutang ke kita' };
export const JENIS_TRANSAKSI = { keluar: 'Pengeluaran', masuk: 'Pemasukan', transfer: 'Transfer', setor: 'Setoran tabungan' };

export const HARI_PENGINGAT = 3;
export const HARI_BISA_DIPULIHKAN = 30;
export const HARI_UNDANGAN = 7;

/** Kategori awal untuk keluarga baru: [nama, jenis, kode]. */
export const KATEGORI_BAWAAN = [
    ['Belanja dapur', 'keluar', null],
    ['Sekolah', 'keluar', null],
    ['Transportasi', 'keluar', null],
    ['Listrik, air, internet', 'keluar', null],
    ['Hiburan', 'keluar', null],
    ['Jajan anak', 'keluar', null],
    ['Lain-lain', 'keluar', null],
    ['Cicilan utang', 'keluar', 'cicilan'],
    ['Gaji', 'masuk', null],
    ['Pemasukan lain', 'masuk', null],
    ['Pelunasan piutang', 'masuk', 'pelunasan'],
];
