import { daftarTransaksi } from '@/lib/data';
import { JENIS_TRANSAKSI } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';
import { hariIni } from '@/lib/tanggal';

/** Mengunduh transaksi sesuai saringan yang sedang dipakai. */
export async function GET(request) {
    const anggota = await wajibAnggota();
    const { isi } = await daftarTransaksi(anggota, { saringan: Object.fromEntries(new URL(request.url).searchParams) });
    const baris = [
        ['Tanggal', 'Jenis', 'Jumlah', 'Dompet', 'Dompet tujuan', 'Kategori', 'Dicatat oleh', 'Catatan'],
        ...isi.map((t) => [t.tanggal, JENIS_TRANSAKSI[t.jenis], t.jumlah, t.dompet, t.dompet_tujuan, t.kategori, t.pencatat, t.catatan]),
    ];

    // Tanda di awal (BOM) supaya Excel membaca huruf dengan benar.
    return new Response(`\uFEFF${baris.map((kolom) => kolom.map(sel).join(',')).join('\n')}\n`, {
        headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="transaksi-${hariIni()}.csv"`, 'Cache-Control': 'private, no-store' },
    });
}

/** Teks yang diawali = + - @ bisa dijalankan Excel sebagai rumus, jadi diberi tanda petik. */
function sel(isi) {
    const teks = String(isi ?? '').replace(/^(?=[=+\-@\t\r])/, "'");

    return `"${teks.replaceAll('"', '""')}"`;
}
