// Semua angka turunan (saldo, terpakai, terkumpul) dihitung di sini dari tabel transaksi. Tidak ada saldo yang disimpan.
import { q } from './db.js';
import { hariIni, rentangBulan, tambahHari, teksHari } from './tanggal.js';

/** [{ id: 1, total: 500 }] menjadi { 1: 500 } */
const jadiPeta = (baris) => Object.fromEntries(baris.map((b) => [b.id, b.total]));

/** Saldo = saldo awal + masuk + transfer masuk - keluar - transfer keluar - setoran. Hasil: { dompet_id: saldo } */
export async function saldoPerDompet(keluargaId) {
    return jadiPeta(await q(
        `SELECT d.id, d.saldo_awal
            + COALESCE((SELECT SUM(IF(t.jenis = 'masuk', t.jumlah, -t.jumlah)) FROM transaksi t WHERE t.dompet_id = d.id AND t.deleted_at IS NULL), 0)
            + COALESCE((SELECT SUM(t.jumlah) FROM transaksi t WHERE t.dompet_tujuan_id = d.id AND t.deleted_at IS NULL), 0) AS total
         FROM dompet d WHERE d.keluarga_id = ?`,
        [keluargaId],
    ));
}

/** { kategori_id: total pengeluaran di bulan itu } */
export async function terpakaiPerKategori(keluargaId, bulan) {
    return jadiPeta(await q(
        `SELECT kategori_id AS id, SUM(jumlah) AS total FROM transaksi
         WHERE keluarga_id = ? AND jenis = 'keluar' AND deleted_at IS NULL AND tanggal BETWEEN ? AND ? GROUP BY kategori_id`,
        [keluargaId, ...rentangBulan(bulan)],
    ));
}

/** Batas yang berlaku di suatu bulan = batas terakhir yang diatur sampai bulan itu. { kategori_id: batas } */
export async function batasPerKategori(keluargaId, bulan) {
    // Diurutkan dari bulan lama, jadi yang tersisa di peta adalah batas yang paling baru.
    return jadiPeta(await q('SELECT kategori_id AS id, batas AS total FROM anggaran WHERE keluarga_id = ? AND bulan <= ? ORDER BY bulan', [keluargaId, bulan]));
}

/** { target_id: total setoran } */
export async function terkumpulPerTarget(keluargaId) {
    return jadiPeta(await q(
        `SELECT target_id AS id, SUM(jumlah) AS total FROM transaksi
         WHERE keluarga_id = ? AND jenis = 'setor' AND deleted_at IS NULL GROUP BY target_id`,
        [keluargaId],
    ));
}

/** Saldo gabungan beberapa dompet di akhir setiap hari, dari yang paling lama sampai hari ini. */
export async function saldoHarian(keluargaId, idDompet, saldo, jumlahHari = 60) {
    const transaksi = await q(
        'SELECT tanggal, jenis, jumlah, dompet_id, dompet_tujuan_id FROM transaksi WHERE keluarga_id = ? AND deleted_at IS NULL AND tanggal > ?',
        [keluargaId, tambahHari(hariIni(), -jumlahHari)],
    );
    const perTanggal = Map.groupBy(transaksi, (t) => t.tanggal);

    // Mulai dari saldo hari ini, lalu mundur sambil membatalkan transaksi tiap hari.
    let total = idDompet.reduce((jumlah, id) => jumlah + saldo[id], 0);
    const hasil = [];
    for (let i = 0; i < jumlahHari; i++) {
        const tanggal = tambahHari(hariIni(), -i);
        hasil.unshift({ tanggal: teksHari(tanggal), saldo: total });
        for (const t of perTanggal.get(tanggal) ?? []) {
            if (idDompet.includes(t.dompet_id)) total += t.jenis === 'masuk' ? -t.jumlah : t.jumlah;
            if (idDompet.includes(t.dompet_tujuan_id)) total -= t.jumlah;
        }
    }

    return hasil;
}
