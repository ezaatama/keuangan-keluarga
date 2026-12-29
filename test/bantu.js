// Alat bantu test. Nama database selalu diperiksa supaya test tidak pernah menghapus data asli.
import mysql from 'mysql2/promise';
import { ambilPool, q, satu, sekarang, tambah, ubah } from '../lib/db.js';
import { saldoPerDompet } from '../lib/hitung.js';
import { buatKeluargaBaru } from '../lib/keluarga.js';
import { mulaiSesi } from '../lib/sesi.js';
import { hariIni } from '../lib/tanggal.js';
import { buatTabel } from '../skrip/buat-tabel.js';

const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE } = process.env;
if (!DB_DATABASE?.startsWith('keuangan_keluarga_test_')) throw new Error('Jalankan lewat: npm test');

async function perintahServer(sql) {
    const koneksi = await mysql.createConnection({ host: DB_HOST, port: Number(DB_PORT || 3306), user: DB_USERNAME, password: DB_PASSWORD });
    await koneksi.query(sql, [DB_DATABASE]);
    await koneksi.end();
}
export async function siapkan() {
    await perintahServer('DROP DATABASE IF EXISTS ??');
    await perintahServer('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    await buatTabel();
}
export async function bersihkan() {
    await ambilPool().end();
    await perintahServer('DROP DATABASE ??');
}

// Sandinya "password".
const SANDI = '$2y$04$yyhOa9L3p7PHsxA7WuLa9OHAkzWRwj.HFpxRlfRnu.qlYTpgSl0vO';
let nomor = 0;
export const buatPengguna = async () => {
    const email = `uji${++nomor}@contoh.test`;

    return { email, nama: `Uji ${nomor}`, id: await tambah('pengguna', { nama: `Uji ${nomor}`, email, password: SANDI, email_verified_at: sekarang() }) };
};

/** Keluarga baru dengan satu admin dan dompet tunai berisi Rp1.000.000. */
export async function buatAdmin() {
    const pengguna = await buatPengguna();
    const keluarga_id = await buatKeluargaBaru('Keluarga Uji', pengguna.id);
    await q('UPDATE dompet SET saldo_awal = 1000000 WHERE keluarga_id = ?', [keluarga_id]);

    return { ...(await satu('SELECT * FROM anggota_keluarga WHERE keluarga_id = ?', [keluarga_id])), pengguna };
}
export async function tambahAnggota({ keluarga_id }, peran) {
    const pengguna = await buatPengguna();
    const id = await tambah('anggota_keluarga', { keluarga_id, pengguna_id: pengguna.id, peran });

    return { id, keluarga_id, peran, pengguna };
}

/** Masuk sebagai anggota ini, seperti membuka browser baru. */
export async function sebagai({ pengguna }) {
    cookieTest.clear();
    await mulaiSesi(pengguna.id);
}

/** Mengirim formulir. Hasil: { ke, salah, pesan, urungkan } */
export async function kirim(aksi, data = {}, ...id) {
    const form = new FormData();
    for (const [nama, nilai] of Object.entries(data)) for (const n of [nilai].flat()) if (n !== null) form.append(nama, String(n));
    cookieTest.delete('pesan');
    const hasil = await aksi(...id, {}, form).catch((k) => {
        if (k?.ke) return { ke: k.ke };
        throw k;
    });
    const pesan = JSON.parse(Buffer.from(cookieTest.get('pesan') ?? '', 'base64url').toString() || '{}');

    return { ...hasil, pesan: pesan.teks, urungkan: pesan.urungkan };
}

export const dompet = (a) => satu('SELECT * FROM dompet WHERE keluarga_id = ? ORDER BY id LIMIT 1', [a.keluarga_id]);
export const kategori = (a, nama = 'Hiburan') => satu('SELECT * FROM kategori WHERE keluarga_id = ? AND nama = ?', [a.keluarga_id, nama]);
export const saldo = async (a, idDompet) => (await saldoPerDompet(a.keluarga_id))[idDompet ?? (await dompet(a)).id];
export const baris = (tabel, id) => satu(`SELECT * FROM ${tabel} WHERE id = ?`, [id]);
export const semua = (tabel, a) => q(`SELECT * FROM ${tabel} WHERE keluarga_id = ? ORDER BY id`, [a.keluarga_id]);

/** Isian pengeluaran yang valid. Ubah sebagian lewat ganti. */
export const isian = async (a, ganti = {}) => ({ jenis: 'keluar', jumlah: '100.000', tanggal: hariIni(), dompet_id: (await dompet(a)).id, kategori_id: (await kategori(a)).id, ...ganti });
export { ubah };
