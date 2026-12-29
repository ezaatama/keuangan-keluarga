// Pesan di halaman Notifikasi sekaligus email. Anak tidak menerima apa pun.
import { q, sekarang } from './db.js';
import { alamat, kirimEmail } from './email.js';
import { batasPerKategori, terpakaiPerKategori } from './hitung.js';
import { HARI_BISA_DIPULIHKAN, HARI_PENGINGAT } from './konstanta.js';
import { rupiah } from './tampilan.js';
import { hariIni, tambahHari, teksBulan, teksLengkap } from './tanggal.js';

/** Mengembalikan persen terpakai jika sudah 80% atau lebih, selain itu null. */
export async function cekAnggaran(keluargaId, kategoriId, tanggal) {
    const bulan = tanggal.slice(0, 7);
    const batas = (await batasPerKategori(keluargaId, bulan))[kategoriId] ?? 0;
    if (batas === 0) return null;

    const terpakai = (await terpakaiPerKategori(keluargaId, bulan))[kategoriId] ?? 0;
    const persen = Math.floor((terpakai * 100) / batas);
    if (persen < 80) return null;

    const [kategori] = await q('SELECT nama FROM kategori WHERE id = ?', [kategoriId]);
    await kirim(
        keluargaId,
        `anggaran:${kategoriId}:${bulan}:${persen >= 100 ? 100 : 80}`,
        `Anggaran ${kategori.nama} bulan ${teksBulan(tanggal)} sudah terpakai ${persen}%.`,
    );

    return persen;
}

/** Dipanggil setiap hari oleh netlify/functions/harian.mjs untuk semua keluarga. */
export async function tugasHarian() {
    const batasTanggal = tambahHari(hariIni(), HARI_PENGINGAT);

    for (const t of await q('SELECT * FROM tagihan WHERE lunas_pada IS NULL AND jatuh_tempo <= ?', [batasTanggal])) {
        await kirim(t.keluarga_id, `tagihan:${t.id}:${t.jatuh_tempo}`, `Tagihan ${t.nama} sebesar ${rupiah(t.jumlah)} jatuh tempo ${teksLengkap(t.jatuh_tempo)}.`);
    }

    const utang = await q(
        `SELECT * FROM (SELECT u.*, u.pokok - COALESCE((SELECT SUM(jumlah) FROM transaksi WHERE utang_id = u.id AND deleted_at IS NULL), 0) AS sisa
         FROM utang u WHERE u.jatuh_tempo <= ?) x WHERE sisa > 0`,
        [batasTanggal],
    );
    for (const u of utang) {
        const jenis = u.jenis === 'utang' ? 'Utang' : 'Piutang';
        await kirim(u.keluarga_id, `utang:${u.id}:${u.jatuh_tempo}`, `${jenis} ${u.pihak} sisa ${rupiah(u.sisa)} jatuh tempo ${teksLengkap(u.jatuh_tempo)}.`);
    }

    // Pembersihan: transaksi terhapus lebih dari 30 hari, sesi lama, dan hitungan percobaan masuk.
    await q('DELETE FROM transaksi WHERE deleted_at < ?', [sekarang(-HARI_BISA_DIPULIHKAN * 86400)]);
    await q('DELETE FROM sesi WHERE kedaluwarsa < ?', [sekarang()]);
    await q('DELETE FROM percobaan WHERE sampai < ?', [sekarang()]);
}

async function kirim(keluargaId, kunci, isi) {
    const penerima = await q(
        `SELECT a.id, p.email FROM anggota_keluarga a JOIN pengguna p ON p.id = a.pengguna_id
         WHERE a.keluarga_id = ? AND a.peran <> 'anak' AND a.deleted_at IS NULL`,
        [keluargaId],
    );
    await Promise.all(penerima.map(async ({ id, email }) => {
        // Kunci yang sama sudah pernah dikirim: baris tidak bertambah, jadi email tidak dikirim lagi.
        const { affectedRows } = await q(
            'INSERT IGNORE INTO notifikasi (keluarga_id, anggota_id, kunci, isi, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
            [keluargaId, id, kunci, isi.slice(0, 255), sekarang(), sekarang()],
        );
        if (affectedRows) await kirimEmail({ ke: email, judul: 'Pengingat keuangan keluarga', isi, tombol: 'Buka dasbor', url: alamat('/dasbor') });
    }));
}
