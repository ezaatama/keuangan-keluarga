// Semua tanggal adalah teks "2026-12-28" dalam WIB, supaya tidak bergeser oleh zona waktu server.
import { sekarang } from './db.js';

const HARI = 86400_000;
const keDate = (tanggal) => new Date(`${tanggal}T00:00:00Z`);
const keTeks = (date) => date.toISOString().slice(0, 10);

export const hariIni = () => sekarang().slice(0, 10);
export const bulanIni = () => hariIni().slice(0, 7);
export const tambahHari = (tanggal, jumlah) => keTeks(new Date(keDate(tanggal).getTime() + jumlah * HARI));
export const selisihHari = (dari, sampai) => Math.round((keDate(sampai) - keDate(dari)) / HARI);

/** 31 Januari + 1 bulan = 28 Februari. Isi hariAsli = 31 supaya bulan berikutnya kembali ke 31. */
export function tambahBulan(tanggal, jumlah, hariAsli = Number(tanggal.slice(8))) {
    const [tahun, bulan] = tanggal.split('-').map(Number);
    const hariTerakhir = new Date(Date.UTC(tahun, bulan + jumlah, 0)).getUTCDate();

    return keTeks(new Date(Date.UTC(tahun, bulan - 1 + jumlah, Math.min(hariAsli, hariTerakhir))));
}

/** ['2026-12-01', '2026-12-31'] */
export const rentangBulan = (bulan) => [`${bulan}-01`, tambahBulan(`${bulan}-01`, 0, 31)];

export function tanggalValid(teks) {
    return /^\d{4}-\d{2}-\d{2}$/.test(teks) && !Number.isNaN(keDate(teks).getTime()) && keTeks(keDate(teks)) === teks;
}

const format = (pilihan) => {
    const intl = new Intl.DateTimeFormat('id-ID', { ...pilihan, timeZone: 'UTC' });

    return (tanggal) => intl.format(keDate(tanggal.slice(0, 10)));
};
export const teksPendek = format({ day: 'numeric', month: 'short' }); // 28 Des
export const teksTanggal = format({ day: 'numeric', month: 'short', year: 'numeric' }); // 28 Des 2026
export const teksHari = format({ day: 'numeric', month: 'long' }); // 28 Desember
export const teksLengkap = format({ day: 'numeric', month: 'long', year: 'numeric' }); // 28 Desember 2026
export const teksBulan = format({ month: 'long', year: 'numeric' }); // Desember 2026
export const teksWaktu = (waktu) => `${teksTanggal(waktu)} ${waktu.slice(11, 16)}`;

/** Contoh: "8 bulan 27 hari lagi", "Besok", "Terlambat 2 hari". Paling banyak dua satuan. */
export function teksSisaWaktu(tanggal) {
    const hari = selisihHari(hariIni(), tanggal);
    if (hari === 0) return 'Jatuh tempo hari ini';
    if (hari === 1) return 'Besok';

    const [awal, akhir] = hari < 0 ? [tanggal, hariIni()] : [hariIni(), tanggal];
    let bulan = 0;
    while (tambahBulan(awal, bulan + 1) <= akhir) bulan++;
    const durasi = teksDurasi({ tahun: Math.floor(bulan / 12), bulan: bulan % 12, hari: selisihHari(tambahBulan(awal, bulan), akhir) });

    return hari < 0 ? `Terlambat ${durasi}` : `${durasi} lagi`;
}

/** { tahun: 1, bulan: 0, hari: 5 } menjadi "1 tahun 5 hari". */
export const teksDurasi = (bagian) => Object.entries(bagian).filter(([, jumlah]) => jumlah > 0).slice(0, 2)
    .map(([satuan, jumlah]) => `${jumlah} ${satuan}`).join(' ');
