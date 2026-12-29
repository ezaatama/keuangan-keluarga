// Pembacaan data yang dipakai lebih dari satu halaman.
import { q, satu } from './db.js';
import { saldoPerDompet } from './hitung.js';
import { JENIS_TRANSAKSI } from './konstanta.js';
import { rentangBulan } from './tanggal.js';

export const PER_HALAMAN = 50;

/** Dompet yang boleh dilihat dan dipakai, beserta saldonya. Anak hanya mendapat dompet yang dibagikan kepadanya. */
export async function dompetTersedia(anggota) {
    const [dompet, saldo] = await Promise.all([
        anggota.peran === 'anak'
            ? q('SELECT d.* FROM dompet d JOIN dompet_anak da ON da.dompet_id = d.id WHERE d.keluarga_id = ? AND da.anggota_id = ? ORDER BY d.id', [anggota.keluarga_id, anggota.id])
            : q('SELECT * FROM dompet WHERE keluarga_id = ? ORDER BY id', [anggota.keluarga_id]),
        saldoPerDompet(anggota.keluarga_id),
    ]);

    return dompet.map((d) => ({ ...d, saldo: saldo[d.id] }));
}

/** Kategori aktif. Isi termasukId supaya kategori lama milik sebuah transaksi ikut walaupun sudah diarsipkan. */
export const kategoriAktif = (anggota, termasukId = null) => q(
    'SELECT * FROM kategori WHERE keluarga_id = ? AND (diarsipkan = 0 OR id = ?) ORDER BY id', [anggota.keluarga_id, termasukId],
);

export const daftarTarget = (anggota) => q('SELECT * FROM target_tabungan WHERE keluarga_id = ? ORDER BY tenggat, id', [anggota.keluarga_id]);

export const tagihanBelumLunas = (anggota) => q('SELECT * FROM tagihan WHERE keluarga_id = ? AND lunas_pada IS NULL ORDER BY jatuh_tempo, id', [anggota.keluarga_id]);

export const daftarUtang = (anggota) => q(
    `SELECT u.*, u.pokok - COALESCE((SELECT SUM(jumlah) FROM transaksi WHERE utang_id = u.id AND deleted_at IS NULL), 0) AS sisa
     FROM utang u WHERE u.keluarga_id = ? ORDER BY u.jatuh_tempo, u.id`,
    [anggota.keluarga_id],
);

export const daftarAnggota = (keluargaId) => q(
    `SELECT a.id, a.peran, COALESCE(p.nama, 'Mantan anggota') AS nama, p.email FROM anggota_keluarga a
     LEFT JOIN pengguna p ON p.id = a.pengguna_id WHERE a.keluarga_id = ? AND a.deleted_at IS NULL ORDER BY a.id`,
    [keluargaId],
);

/** Syarat SQL transaksi yang boleh dilihat. Anak hanya melihat catatannya sendiri. */
export function transaksiTerlihat(anggota, { terhapus = false } = {}) {
    const syarat = [`t.keluarga_id = ? AND t.deleted_at IS ${terhapus ? 'NOT ' : ''}NULL`];
    const nilai = [anggota.keluarga_id];
    if (anggota.peran === 'anak') {
        syarat.push('t.dicatat_oleh = ?');
        nilai.push(anggota.id);
    }

    return { syarat, nilai };
}

/** saringan: { cari, bulan, jenis } dari alamat halaman. Yang tidak valid diabaikan. Tanpa batas = semua baris. */
export async function daftarTransaksi(anggota, { saringan = {}, terhapus = false, halaman = 1, batas = null } = {}) {
    const { syarat, nilai } = transaksiTerlihat(anggota, { terhapus });
    const { cari, bulan, jenis } = saringan;
    if (Object.hasOwn(JENIS_TRANSAKSI, jenis ?? '')) {
        syarat.push('t.jenis = ?');
        nilai.push(jenis);
    }
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan ?? '')) {
        syarat.push('t.tanggal BETWEEN ? AND ?');
        nilai.push(...rentangBulan(bulan));
    }
    if (typeof cari === 'string' && cari.trim()) {
        syarat.push('(t.catatan LIKE ? OR k.nama LIKE ?)');
        nilai.push(...Array(2).fill(`%${cari.trim().slice(0, 100)}%`));
    }

    const dari = `FROM transaksi t
        JOIN dompet d ON d.id = t.dompet_id
        LEFT JOIN dompet dt ON dt.id = t.dompet_tujuan_id
        LEFT JOIN kategori k ON k.id = t.kategori_id
        JOIN anggota_keluarga a ON a.id = t.dicatat_oleh
        LEFT JOIN pengguna p ON p.id = a.pengguna_id
        WHERE ${syarat.join(' AND ')}`;
    const urutan = terhapus ? 't.deleted_at DESC, t.id DESC' : 't.tanggal DESC, t.id DESC';

    const [isi, { total }] = await Promise.all([
        q(
            `SELECT t.*, d.nama AS dompet, dt.nama AS dompet_tujuan, k.nama AS kategori, COALESCE(p.nama, 'Mantan anggota') AS pencatat
             ${dari} ORDER BY ${urutan} ${batas ? 'LIMIT ? OFFSET ?' : ''}`,
            batas ? [...nilai, batas, (halaman - 1) * batas] : nilai,
        ),
        satu(`SELECT COUNT(*) AS total ${dari}`, nilai),
    ]);

    return { isi, total };
}

/** Nomor halaman dari ?halaman=2 */
export const nomorHalaman = (nilai) => Math.min(100_000, Math.max(1, Math.trunc(Number(nilai)) || 1));
