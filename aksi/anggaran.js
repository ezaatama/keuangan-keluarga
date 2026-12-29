'use server';

import { aksi, beriPesan, selesai } from '@/lib/aksi';
import { dalamTransaksi, q, satu, sekarang, tambah, ubah } from '@/lib/db';
import { Salah } from '@/lib/salah';
import { cari, wajibAnggota } from '@/lib/sesi';
import { bulanIni } from '@/lib/tanggal';
import { boleh, periksa, pilihan, teks, uang } from '@/lib/validasi';

export const simpanKategori = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin');
    const lama = id === null ? null : await cari('kategori', anggota, id);
    // Batas boleh dikosongkan, artinya tanpa batas.
    const { batas, ...data } = periksa(form, { nama: teks(50), batas: boleh(uang(0)), ...(!lama && { jenis: pilihan(['masuk', 'keluar']) }) });

    await dalamTransaksi(async () => {
        const idKategori = id ?? (await tambah('kategori', { ...data, keluarga_id: anggota.keluarga_id }));
        if (lama) await ubah('kategori', id, data);
        if ((lama ?? data).jenis === 'keluar') {
            await q(
                `INSERT INTO anggaran (keluarga_id, kategori_id, bulan, batas, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE batas = VALUES(batas), updated_at = VALUES(updated_at)`,
                [anggota.keluarga_id, idKategori, bulanIni(), batas ?? 0, sekarang(), sekarang()],
            );
        }
    });
    await selesai('/anggaran', 'Kategori tersimpan.');
});

/** Kategori yang sudah dipakai hanya diarsipkan, yang belum dipakai dihapus. */
export const hapusKategori = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    const kategori = await cari('kategori', anggota, id);
    if (kategori.kode) throw new Salah('Kategori ini dipakai oleh menu utang, jadi hanya bisa diganti namanya.');

    const dipakai = (await satu('SELECT id FROM transaksi WHERE kategori_id = ? LIMIT 1', [id])) || (await satu('SELECT id FROM tagihan WHERE kategori_id = ? LIMIT 1', [id]));
    if (dipakai) {
        await ubah('kategori', id, { diarsipkan: 1 });
        await selesai('/anggaran', 'Kategori diarsipkan.');
    }
    await q('DELETE FROM kategori WHERE id = ?', [id]);
    await selesai('/anggaran', 'Kategori dihapus.');
});

export const aktifkanKategori = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    await cari('kategori', anggota, id);
    await ubah('kategori', id, { diarsipkan: 0 });
    await beriPesan('Kategori diaktifkan lagi.');
});
