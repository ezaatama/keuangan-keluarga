'use server';

import { aksi, selesai } from '@/lib/aksi';
import { aturanBayar } from '@/lib/aturan';
import { dompetTersedia } from '@/lib/data';
import { q, satu, tambah, ubah } from '@/lib/db';
import { terkumpulPerTarget } from '@/lib/hitung';
import { Salah } from '@/lib/salah';
import { cari, wajibAnggota } from '@/lib/sesi';
import { simpanTransaksi } from '@/lib/transaksi';
import { periksa, tanggal, teks, uang } from '@/lib/validasi';

export const simpanTarget = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin', 'anggota');
    if (id !== null) await cari('target_tabungan', anggota, id);
    const data = periksa(form, { nama: teks(100), nilai_target: uang(), tenggat: tanggal() });

    if (id !== null) await ubah('target_tabungan', id, data);
    else await tambah('target_tabungan', { ...data, keluarga_id: anggota.keluarga_id });
    await selesai('/tabungan', 'Target tersimpan.');
});

export const hapusTarget = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin', 'anggota');
    await cari('target_tabungan', anggota, id);
    if (await satu('SELECT id FROM transaksi WHERE target_id = ? LIMIT 1', [id])) throw new Salah('Target yang sudah punya setoran tidak bisa dihapus.');
    await q('DELETE FROM target_tabungan WHERE id = ?', [id]);
    await selesai('/tabungan', 'Target dihapus.');
});

export const setor = aksi(async (form, id) => {
    const anggota = await wajibAnggota();
    const target = await cari('target_tabungan', anggota, id);
    const data = periksa(form, aturanBayar(await dompetTersedia(anggota)));

    await simpanTransaksi(anggota, { ...data, jenis: 'setor', target_id: id, catatan: target.nama });
    const terkumpul = (await terkumpulPerTarget(anggota.keluarga_id))[id];
    await selesai('/tabungan', terkumpul >= target.nilai_target ? `Target ${target.nama} tercapai!` : 'Setoran tersimpan.');
});
