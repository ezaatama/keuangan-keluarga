import { dalamTransaksi, satu, sekarang, tambah } from './db.js';
import { KATEGORI_BAWAAN } from './konstanta.js';
import { tandaCocok, tandaTangani } from './tanda.js';

/** Membuat keluarga lengkap dengan admin pertama, dompet tunai, dan kategori bawaan. */
export function buatKeluargaBaru(nama, idPengguna) {
    return dalamTransaksi(async () => {
        const keluarga_id = await tambah('keluarga', { nama });
        await tambah('anggota_keluarga', { keluarga_id, pengguna_id: idPengguna, peran: 'admin' });
        await tambah('dompet', { keluarga_id, nama: 'Tunai', jenis: 'tunai', saldo_awal: 0 });
        for (const [namaKategori, jenis, kode] of KATEGORI_BAWAAN) await tambah('kategori', { keluarga_id, nama: namaKategori, jenis, kode });

        return keluarga_id;
    });
}

export const tautanUndangan = (u) => `/undangan/${u.id}?ttd=${tandaTangani('undangan', u.id, u.email, u.kedaluwarsa)}`;

/** Undangan yang tanda tangannya cocok dan belum kedaluwarsa, atau null. */
export async function undanganBerlaku(id, ttd) {
    const u = await satu('SELECT u.*, k.nama AS nama_keluarga FROM undangan u JOIN keluarga k ON k.id = u.keluarga_id WHERE u.id = ?', [Number(id) || 0]);

    return u && u.kedaluwarsa > sekarang() && tandaCocok(ttd, 'undangan', u.id, u.email, u.kedaluwarsa) ? u : null;
}
