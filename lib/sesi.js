// Siapa yang sedang membuka website, dan apa yang boleh dibukanya.
// Setiap halaman dan setiap aksi WAJIB memanggil wajibMasuk() atau wajibAnggota() di baris pertamanya.
import { randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { q, satu, sekarang } from './db.js';
import { Salah } from './salah.js';
import { sidikJari } from './tanda.js';

const HARI = 86400;

/** Pengguna yang sedang masuk, atau null. cache(): cukup sekali membaca database per halaman. */
export const bacaPengguna = cache(async () => {
    const token = (await cookies()).get('sesi')?.value;
    if (!token) return null;

    return (await satu(
        `SELECT p.id, p.nama, p.email, p.email_verified_at, s.id AS sesi_id, s.keluarga_id AS keluarga_dipilih
         FROM sesi s JOIN pengguna p ON p.id = s.pengguna_id
         WHERE s.id = ? AND s.kedaluwarsa > ? AND p.dinonaktifkan_pada IS NULL`,
        [sidikJari(token), sekarang()],
    )) ?? null;
});

/** Keanggotaan di keluarga yang sedang dibuka: { id, keluarga_id, peran, nama, nama_keluarga, semua }, atau null. */
export const bacaAnggota = cache(async () => {
    const pengguna = await bacaPengguna();
    if (!pengguna) return null;

    const semua = await q(
        `SELECT a.id, a.keluarga_id, a.peran, k.nama AS nama_keluarga FROM anggota_keluarga a JOIN keluarga k ON k.id = a.keluarga_id
         WHERE a.pengguna_id = ? AND a.deleted_at IS NULL ORDER BY a.id`,
        [pengguna.id],
    );
    const aktif = semua.find((a) => a.keluarga_id === pengguna.keluarga_dipilih) ?? semua[0];

    return aktif ? { ...aktif, nama: pengguna.nama, semua } : null;
});

export async function wajibMasuk() {
    return (await bacaPengguna()) ?? redirect('/masuk');
}

/** wajibAnggota() untuk semua anggota, wajibAnggota('admin', 'anggota') untuk peran tertentu saja. */
export async function wajibAnggota(...peran) {
    await wajibMasuk();
    const anggota = (await bacaAnggota()) ?? redirect('/keluarga/buat');
    if (peran.length && !peran.includes(anggota.peran)) redirect('/tidak-diizinkan');

    return anggota;
}

/** Satu baris milik keluarga ini. Milik keluarga lain dianggap tidak ada (404). */
export async function cari(tabel, anggota, id) {
    return (await satu(`SELECT * FROM ${tabel} WHERE id = ? AND keluarga_id = ?`, [Number(id) || 0, anggota.keluarga_id])) ?? notFound();
}

/** Transaksi yang boleh diubah anggota ini. Selain admin, hanya catatannya sendiri. */
export async function cariTransaksi(anggota, id, terhapus = false) {
    const t = await cari('transaksi', anggota, id);
    if (Boolean(t.deleted_at) !== terhapus) notFound();
    if (anggota.peran !== 'admin' && t.dicatat_oleh !== anggota.id) redirect('/tidak-diizinkan');

    return t;
}

export async function mulaiSesi(idPengguna, ingat = false) {
    const token = randomBytes(32).toString('hex');
    const lama = ingat ? 30 * HARI : HARI;
    // Database hanya menyimpan sidik jarinya, jadi isi tabel yang bocor tidak bisa dipakai masuk.
    await q('INSERT INTO sesi (id, pengguna_id, kedaluwarsa) VALUES (?, ?, ?)', [sidikJari(token), idPengguna, sekarang(lama)]);
    (await cookies()).set('sesi', token, {
        httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', ...(ingat && { maxAge: lama }),
    });
}

export async function akhiriSesi() {
    const token = (await cookies()).get('sesi')?.value;
    if (token) await q('DELETE FROM sesi WHERE id = ?', [sidikJari(token)]);
    (await cookies()).delete('sesi');
}

/** Menolak jika sudah dilakukan lebih dari maks kali dalam sekian detik. */
export async function batasi(kunci, maks, detik, isian = 'umum') {
    kunci = sidikJari(kunci);
    await q(
        `INSERT INTO percobaan (kunci, jumlah, sampai) VALUES (?, 1, ?)
         ON DUPLICATE KEY UPDATE jumlah = IF(sampai < ?, 1, jumlah + 1), sampai = IF(sampai < ?, VALUES(sampai), sampai)`,
        [kunci, sekarang(detik), sekarang(), sekarang()],
    );
    const { jumlah } = await satu('SELECT jumlah FROM percobaan WHERE kunci = ?', [kunci]);
    if (jumlah > maks) throw new Salah({ [isian]: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.' });
}

/** Alamat IP dari Netlify. Header ini tidak bisa dipalsukan pengunjung di sana. */
export const ip = async () => (await headers()).get('x-nf-client-connection-ip') ?? 'lokal';
