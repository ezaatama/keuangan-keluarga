import { AsyncLocalStorage } from 'node:async_hooks';
import mysql from 'mysql2/promise';

const koneksiTransaksi = new AsyncLocalStorage();

function buatPool() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_DATABASE,
        ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
        connectionLimit: 5,
        maxIdle: 1, // fungsi Netlify sering tidur, jangan menahan banyak koneksi
        idleTimeout: 30000,
        dateStrings: true, // tanggal dibaca sebagai teks "2026-12-28", bukan objek Date
        decimalNumbers: true, // hasil SUM() menjadi angka
        stringifyObjects: true, // objek dari luar tidak pernah menjadi potongan SQL
    });
    pool.pool.on('connection', (koneksi) => koneksi.query("SET time_zone = '+07:00'"));

    return pool;
}

// Disimpan di globalThis supaya mode dev tidak membuat pool baru setiap file disimpan.
export const ambilPool = () => (globalThis.poolKeuangan ??= buatPool());

/** Menjalankan SQL. Nilai SELALU lewat tanda tanya: q('SELECT * FROM dompet WHERE id = ?', [id]) */
export async function q(sql, nilai = []) {
    const [hasil] = await (koneksiTransaksi.getStore() ?? ambilPool()).query(sql, nilai);

    return hasil;
}

/** Baris pertama, atau undefined. */
export const satu = async (sql, nilai) => (await q(sql, nilai))[0];

/** Menambah satu baris dan mengembalikan id-nya. Nama kolom ditulis di kode, bukan dari pengguna. */
export async function tambah(tabel, data) {
    const waktu = { created_at: sekarang(), updated_at: sekarang() };
    const isi = { ...data, ...waktu };
    const hasil = await q(
        `INSERT INTO ${tabel} (${Object.keys(isi).join(', ')}) VALUES (${Object.keys(isi).map(() => '?').join(', ')})`,
        Object.values(isi),
    );

    return hasil.insertId;
}

export async function ubah(tabel, id, data) {
    const isi = { ...data, updated_at: sekarang() };
    await q(`UPDATE ${tabel} SET ${Object.keys(isi).map((kolom) => `${kolom} = ?`).join(', ')} WHERE id = ?`, [...Object.values(isi), id]);
}

/** Semua q() di dalam fungsi ini berhasil bersama atau batal bersama. */
export async function dalamTransaksi(fungsi) {
    const koneksi = await ambilPool().getConnection();
    try {
        await koneksi.beginTransaction();
        const hasil = await koneksiTransaksi.run(koneksi, fungsi);
        await koneksi.commit();

        return hasil;
    } catch (kesalahan) {
        await koneksi.rollback();
        throw kesalahan;
    } finally {
        koneksi.release();
    }
}

/** Waktu WIB sebagai teks "2026-12-28 14:05:00", sama dengan yang disimpan di database. */
export function sekarang(tambahDetik = 0) {
    return new Date(Date.now() + 7 * 3600_000 + tambahDetik * 1000).toISOString().slice(0, 19).replace('T', ' ');
}
