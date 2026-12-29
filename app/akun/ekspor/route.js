import { q, satu } from '@/lib/db';
import { wajibMasuk } from '@/lib/sesi';

export async function GET() {
    const { id } = await wajibMasuk();
    const data = {
        akun: await satu('SELECT nama, email, created_at FROM pengguna WHERE id = ?', [id]),
        keluarga: await q('SELECT k.nama, a.peran FROM anggota_keluarga a JOIN keluarga k ON k.id = a.keluarga_id WHERE a.pengguna_id = ? AND a.deleted_at IS NULL', [id]),
        transaksi_yang_saya_catat: await q(
            `SELECT t.tanggal, t.jenis, t.jumlah, d.nama AS dompet, k.nama AS kategori, t.catatan FROM transaksi t
             JOIN anggota_keluarga a ON a.id = t.dicatat_oleh JOIN dompet d ON d.id = t.dompet_id LEFT JOIN kategori k ON k.id = t.kategori_id
             WHERE a.pengguna_id = ? AND a.deleted_at IS NULL AND t.deleted_at IS NULL ORDER BY t.tanggal, t.id`,
            [id],
        ),
    };

    return new Response(JSON.stringify(data, null, 4), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="data-saya.json"', 'Cache-Control': 'private, no-store' },
    });
}
