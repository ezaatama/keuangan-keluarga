'use server';

import { aksi, selesai } from '@/lib/aksi';
import { aturanBayar, aturanCicilan } from '@/lib/aturan';
import { teksSisaCicilan } from '@/lib/cicilan';
import { dompetTersedia, kategoriAktif } from '@/lib/data';
import { q, satu, tambah, ubah } from '@/lib/db';
import { JENIS_UTANG } from '@/lib/konstanta';
import { cekAnggaran } from '@/lib/notifikasi';
import { Salah } from '@/lib/salah';
import { cari, wajibAnggota } from '@/lib/sesi';
import { teksLengkap } from '@/lib/tanggal';
import { bayarTagihan as bayarT, bayarUtang as bayarU, sisaUtang } from '@/lib/transaksi';
import { periksa, pilihan, tanggal, teks, uang } from '@/lib/validasi';

/** Tanggal asli (1-31) hanya diganti jika jatuh temponya memang diubah. */
const hariTempo = (lama, jatuhTempo) => (lama?.jatuh_tempo === jatuhTempo ? {} : { hari_tempo: Number(jatuhTempo.slice(8)) });

export const simpanTagihan = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin');
    const lama = id === null ? null : await cari('tagihan', anggota, id);
    const kategori = await kategoriAktif(anggota);
    const data = periksa(form, {
        nama: teks(100), jumlah: uang(), jatuh_tempo: tanggal(), berulang: pilihan([0, 1]),
        kategori_id: pilihan(kategori.filter((k) => k.jenis === 'keluar').map((k) => k.id)),
        ...aturanCicilan(form),
    });
    if (!data.berulang) data.sisa_cicilan = data.satuan_cicilan = null;

    const isi = { ...data, ...hariTempo(lama, data.jatuh_tempo) };
    if (lama) await ubah('tagihan', id, isi);
    else await tambah('tagihan', { ...isi, keluarga_id: anggota.keluarga_id });
    await selesai('/tagihan', 'Tagihan tersimpan.');
});

export const hapusTagihan = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    await cari('tagihan', anggota, id);
    await q('DELETE FROM tagihan WHERE id = ?', [id]);
    await selesai('/tagihan', 'Tagihan dihapus. Catatan pembayarannya tetap ada.');
});

export const bayarTagihan = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin', 'anggota');
    await cari('tagihan', anggota, id);
    const data = periksa(form, { ...aturanBayar(await dompetTersedia(anggota)), periode_tagihan: tanggal() });

    const tagihan = await bayarT(anggota, id, data);
    await cekAnggaran(anggota.keluarga_id, tagihan.kategori_id, data.tanggal);

    const sisa = teksSisaCicilan(tagihan);
    await selesai('/tagihan', tagihan.lunas_pada
        ? 'Tagihan lunas.'
        : `Dibayar. Jatuh tempo berikutnya ${teksLengkap(tagihan.jatuh_tempo)}.${sisa && ` Sisa cicilan ${sisa}.`}`);
});

export const simpanUtang = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin');
    const lama = id === null ? null : await cari('utang', anggota, id);
    const terbayar = lama ? lama.pokok - (await sisaUtang(id)) : 0;
    const data = periksa(form, {
        ...(!lama && { jenis: pilihan(Object.keys(JENIS_UTANG)) }),
        pihak: teks(100), pokok: uang(Math.max(1, terbayar)), jatuh_tempo: tanggal(),
        ...aturanCicilan(form),
    });

    const isi = { ...data, ...hariTempo(lama, data.jatuh_tempo) };
    if (lama) await ubah('utang', id, isi);
    else await tambah('utang', { ...isi, keluarga_id: anggota.keluarga_id });
    await selesai('/tagihan', 'Catatan utang tersimpan.');
});

export const hapusUtang = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    await cari('utang', anggota, id);
    if (await satu('SELECT id FROM transaksi WHERE utang_id = ? LIMIT 1', [id])) throw new Salah('Utang yang sudah punya pembayaran tidak bisa dihapus.');
    await q('DELETE FROM utang WHERE id = ?', [id]);
    await selesai('/tagihan', 'Catatan utang dihapus.');
});

export const bayarUtang = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin', 'anggota');
    await cari('utang', anggota, id);
    const data = periksa(form, aturanBayar(await dompetTersedia(anggota)));

    const utang = await bayarU(anggota, id, data);
    if (utang.jenis === 'utang') await cekAnggaran(anggota.keluarga_id, utang.kategori_id, data.tanggal);

    const sisa = teksSisaCicilan(utang);
    await selesai('/tagihan', utang.sisa === 0 ? 'Lunas.' : `Pembayaran tersimpan.${sisa && ` Sisa cicilan ${sisa}.`}`);
});
