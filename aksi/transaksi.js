'use server';

import { aksi, beriPesan, selesai } from '@/lib/aksi';
import { aturanBayar } from '@/lib/aturan';
import { daftarTarget, dompetTersedia, kategoriAktif } from '@/lib/data';
import { JENIS_TRANSAKSI } from '@/lib/konstanta';
import { cekAnggaran } from '@/lib/notifikasi';
import { Salah } from '@/lib/salah';
import { cariTransaksi, wajibAnggota } from '@/lib/sesi';
import { catatLog, hapusTransaksi as hapus, pulihkanTransaksi as pulihkan, simpanTransaksi as simpan } from '@/lib/transaksi';
import { boleh, periksa, pilihan, teks } from '@/lib/validasi';

export const simpanTransaksi = aksi(async (form, id) => {
    const anggota = await wajibAnggota();
    const lama = id === null ? null : await cariTransaksi(anggota, id);

    let jenisBoleh = anggota.peran === 'anak' ? ['keluar', 'masuk', 'setor'] : Object.keys(JENIS_TRANSAKSI);
    if (lama?.tagihan_id || lama?.utang_id) jenisBoleh = [lama.jenis]; // pembayaran tagihan dan utang tidak boleh berubah jenis

    const [dompet, kategori, target] = await Promise.all([dompetTersedia(anggota), kategoriAktif(anggota, lama?.kategori_id), daftarTarget(anggota)]);
    const jenis = form.get('jenis');
    const data = periksa(form, {
        jenis: pilihan(jenisBoleh),
        ...aturanBayar(dompet),
        catatan: boleh(teks(255)),
        // Isian yang tidak cocok dengan jenisnya diabaikan.
        ...(['masuk', 'keluar'].includes(jenis) && { kategori_id: pilihan(kategori.filter((k) => k.jenis === jenis).map((k) => k.id)) }),
        ...(jenis === 'transfer' && { dompet_tujuan_id: pilihan(dompet.map((d) => d.id)) }),
        ...(jenis === 'setor' && { target_id: pilihan(target.map((t) => t.id)) }),
    });
    if (jenis === 'transfer' && data.dompet_id === data.dompet_tujuan_id) throw new Salah({ dompet_tujuan_id: 'Dompet asal dan tujuan harus berbeda.' });

    await simpan(anggota, data, id);
    if (lama) await catatLog(anggota, `Mengubah transaksi #${id}`);

    const persen = data.jenis === 'keluar' ? await cekAnggaran(anggota.keluarga_id, data.kategori_id, data.tanggal) : null;
    await selesai('/transaksi', persen && anggota.peran !== 'anak' ? `Transaksi tersimpan. Anggaran kategori ini terpakai ${persen}%.` : 'Transaksi tersimpan.');
});

export const hapusTransaksi = aksi(async (_, id) => {
    const anggota = await wajibAnggota();
    await cariTransaksi(anggota, id);
    await hapus(anggota, id);
    await beriPesan('Transaksi dihapus.', id);
});

export const pulihkanTransaksi = aksi(async (_, id) => {
    const anggota = await wajibAnggota();
    await cariTransaksi(anggota, id, true);
    await pulihkan(anggota, id);
    await beriPesan('Transaksi dipulihkan.');
});
