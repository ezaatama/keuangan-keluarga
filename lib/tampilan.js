// Fungsi kecil untuk tampilan. Aman dipakai di server maupun browser.

/** 1500000 menjadi "Rp1.500.000". */
export const rupiah = (angka) => `${angka < 0 ? '−' : ''}Rp${titikRibuan(Math.abs(angka))}`;
/** Untuk skala grafik: 27685000 menjadi "Rp27,7 jt". */
export function rupiahPendek(angka) {
    const [bagi, satuan] = [[1e9, ' M'], [1e6, ' jt'], [1e3, ' rb']].find(([batas]) => Math.abs(angka) >= batas) ?? [1, ''];

    return `${angka < 0 ? '−' : ''}Rp${String(Math.round((Math.abs(angka) / bagi) * 10) / 10).replace('.', ',')}${satuan}`;
}
export const titikRibuan = (angka) => String(angka).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Awal kata yang dikenali => [ikon, warna]. Yang lebih atas menang. Gambar ikon ada di components/Ikon.jsx. */
const KATA_IKON = [
    ['sepeda', 'sepeda', 2],
    ['darurat|asuransi', 'darurat', 3],
    ['libur|wisata|mudik|umrah|haji', 'liburan', 0],
    ['sekolah|kuliah|pendidikan|buku|les\\b', 'sekolah', 0],
    ['listrik|gas\\b|air\\b', 'listrik', 1],
    ['internet|wifi|pulsa', 'internet', 0],
    ['transport|motor|mobil|bensin|parkir', 'transportasi', 1],
    ['hiburan|bioskop|film|game', 'hiburan', 3],
    ['jajan|saku', 'jajan', 3],
    ['sehat|kesehatan|obat|dokter|bpjs', 'kesehatan', 3],
    ['belanja|dapur|makan|sembako', 'belanja', 2],
    ['cicilan|utang|piutang|pinjaman|kredit|kpr', 'cicilan', 1],
    ['gaji|bonus|pemasukan', 'gaji', 2],
    ['rumah|kontrakan|sewa|kos\\b', 'rumah', 2],
].map(([kata, ...ikon]) => [new RegExp(`\\b(?:${kata})`, 'i'), ikon]);

/** Ikon dan warna yang cocok untuk nama kategori, tagihan, atau target. */
export const ikonUntuk = (nama) => KATA_IKON.find(([kata]) => kata.test(nama))?.[1] ?? ['lain', 0];

/**
 * Garis SVG melengkung yang melewati setiap titik dan tidak pernah melampaui nilainya.
 * titik: [[x, y], ...] dengan jarak x yang sama.
 */
export function garisHalus(titik) {
    const jarak = titik[1][0] - titik[0][0];
    // Kemiringan di setiap titik. Nol di puncak dan lembah, supaya lengkungannya tidak kebablasan.
    const miring = titik.map(([, y], i) => {
        if (i === 0 || i === titik.length - 1) return 0;
        const sebelum = y - titik[i - 1][1];
        const sesudah = titik[i + 1][1] - y;

        return sebelum * sesudah > 0 ? (2 * sebelum * sesudah) / (sebelum + sesudah) : 0;
    });

    return titik.slice(1).reduce((garis, [x, y], i) => {
        const angka = [x - (jarak * 2) / 3, titik[i][1] + miring[i] / 3, x - jarak / 3, y - miring[i + 1] / 3, x, y];

        return `${garis}C${angka.map((n) => n.toFixed(1)).join(' ')}`;
    }, `M${titik[0].join(' ')}`);
}
