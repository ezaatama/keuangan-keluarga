// Aturan isian yang dipakai beberapa formulir.
import { angka, pilihan, tanggal, uang } from './validasi.js';

/** Untuk transaksi, bayar tagihan, cicilan, dan setoran. dompet: hasil dompetTersedia(). */
export const aturanBayar = (dompet) => ({
    jumlah: uang(),
    dompet_id: pilihan(dompet.map((d) => d.id)),
    tanggal: tanggal({ takBolehMasaDepan: true }),
});

/** Sisa cicilan boleh kosong. Tahun disimpan sebagai bulan, karena cicilannya tetap dibayar tiap bulan. */
export const aturanCicilan = (form) => {
    const kosong = !String(form.get('sisa_cicilan') ?? '').trim();
    const satuan = form.get('satuan_cicilan');

    return {
        sisa_cicilan: (isi, label) => (kosong ? null : angka(1, 600)(isi, label) * (satuan === 'tahun' ? 12 : 1)),
        satuan_cicilan: (isi, label) => (kosong ? null : pilihan(['hari', 'bulan', 'tahun'])(isi, label).replace('tahun', 'bulan')),
    };
};
