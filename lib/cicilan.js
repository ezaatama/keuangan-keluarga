// Dipakai tagihan dan utang. jatuh_tempo = batas bayar berikutnya, sisa_cicilan = berapa kali bayar lagi.
import { tambahBulan, tambahHari, teksDurasi } from './tanggal.js';

/** Contoh bulanan: tanggal 31 menjadi 28 di Februari, lalu kembali ke 31 di Maret. */
export const tempoBerikutnya = (b) => b.satuan_cicilan === 'hari'
    ? tambahHari(b.jatuh_tempo, 1)
    : tambahBulan(b.jatuh_tempo, 1, b.hari_tempo ?? undefined);

/** Contoh: "10 hari", "3 bulan", "1 tahun 2 bulan". Kosong jika bukan cicilan atau sudah habis. */
export const teksSisaCicilan = (b) => b.satuan_cicilan === 'hari'
    ? teksDurasi({ hari: b.sisa_cicilan })
    : teksDurasi({ tahun: Math.floor((b.sisa_cicilan ?? 0) / 12), bulan: (b.sisa_cicilan ?? 0) % 12 });
