// Satu-satunya tempat yang boleh menulis ke tabel transaksi.
// Setiap perubahan lewat ubahUang(), yang membatalkan semuanya jika saldo dompet menjadi minus.
import { tempoBerikutnya } from './cicilan.js';
import { dalamTransaksi, q, satu, sekarang, tambah, ubah } from './db.js';
import { saldoPerDompet } from './hitung.js';
import { JENIS_TRANSAKSI } from './konstanta.js';
import { Salah } from './salah.js';
import { rupiah } from './tampilan.js';

/** Mencatat transaksi baru, atau mengubah transaksi jika id diisi. Data harus sudah divalidasi. */
export const simpanTransaksi = (anggota, data, id = null) => ubahUang(anggota, () => tulis(anggota, data, id));

export function bayarTagihan(anggota, idTagihan, data) {
    return ubahUang(anggota, async () => {
        // Dibaca setelah terkunci, supaya klik ganda tidak membayar dua periode.
        const tagihan = await milik('tagihan', anggota, idTagihan);
        if (!tagihan || tagihan.lunas_pada || tagihan.jatuh_tempo !== data.periode_tagihan) throw new Salah('Tagihan ini sudah dibayar.');

        await tulis(anggota, { ...data, jenis: 'keluar', kategori_id: tagihan.kategori_id, tagihan_id: tagihan.id, catatan: tagihan.nama });
        await tandaiDibayar('tagihan', tagihan);

        return milik('tagihan', anggota, idTagihan);
    });
}

/** Cicilan utang tercatat sebagai pengeluaran, pelunasan piutang sebagai pemasukan. */
export function bayarUtang(anggota, idUtang, data) {
    return ubahUang(anggota, async () => {
        const utang = await milik('utang', anggota, idUtang);
        const kitaBerutang = utang.jenis === 'utang';
        const kategori = await satu('SELECT id FROM kategori WHERE keluarga_id = ? AND kode = ?', [anggota.keluarga_id, kitaBerutang ? 'cicilan' : 'pelunasan']);

        await tulis(anggota, {
            ...data, jenis: kitaBerutang ? 'keluar' : 'masuk', kategori_id: kategori.id, utang_id: utang.id, catatan: utang.pihak,
            periode_tagihan: utang.sisa_cicilan ? utang.jatuh_tempo : null,
        });
        if (utang.sisa_cicilan) await tandaiDibayar('utang', utang);

        return { ...(await milik('utang', anggota, idUtang)), sisa: await sisaUtang(utang.id), kategori_id: kategori.id };
    });
}

export function hapusTransaksi(anggota, id) {
    return ubahUang(anggota, async () => {
        const t = await milik('transaksi', anggota, id);
        if (t.deleted_at) throw new Salah('Transaksi ini sudah dihapus.');

        const [tabel, induk] = await yangDicicil(anggota, t);
        if (induk) {
            const lebihBaru = await satu(`SELECT id FROM transaksi WHERE ${tabel}_id = ? AND periode_tagihan > ? AND deleted_at IS NULL LIMIT 1`, [induk.id, t.periode_tagihan]);
            if (lebihBaru) throw new Salah('Hapus dulu pembayaran yang lebih baru.');

            // Kembali menunggu dibayar untuk periode itu.
            await ubah(tabel, induk.id, {
                jatuh_tempo: t.periode_tagihan,
                sisa_cicilan: induk.sisa_cicilan === null ? null : induk.sisa_cicilan + 1,
                ...(tabel === 'tagihan' && { lunas_pada: null }),
            });
        }
        await ubah('transaksi', id, { deleted_at: sekarang() });
        await catatLog(anggota, `Menghapus transaksi ${ringkas(t)}`);
    });
}

export function pulihkanTransaksi(anggota, id) {
    return ubahUang(anggota, async () => {
        const t = await milik('transaksi', anggota, id);
        if (!t.deleted_at) throw new Salah('Transaksi ini sudah dipulihkan.');

        const [tabel, induk] = await yangDicicil(anggota, t);
        if (induk) {
            const sudahSelesai = tabel === 'tagihan' ? induk.lunas_pada : induk.sisa_cicilan === 0;
            if (sudahSelesai || induk.jatuh_tempo !== t.periode_tagihan) throw new Salah('Periode ini sudah dibayar dengan transaksi lain.');
            await tandaiDibayar(tabel, induk);
        }
        await ubah('transaksi', id, { deleted_at: null });
        await pastikanUtangTidakLebih(t.utang_id);
        await catatLog(anggota, `Memulihkan transaksi ${ringkas(t)}`);
    });
}

/** Pokok dikurangi semua pembayaran. */
export async function sisaUtang(id) {
    const { sisa } = await satu('SELECT pokok - COALESCE((SELECT SUM(jumlah) FROM transaksi WHERE utang_id = utang.id AND deleted_at IS NULL), 0) AS sisa FROM utang WHERE id = ?', [id]);

    return sisa;
}

export const catatLog = (anggota, aksi) => tambah('log_aktivitas', { keluarga_id: anggota.keluarga_id, anggota_id: anggota.id, aksi: aksi.slice(0, 255) });

// ---------- Hanya dipakai di file ini ----------

function ubahUang(anggota, fungsi) {
    return dalamTransaksi(async () => {
        // Mengunci dompet keluarga ini supaya dua orang tidak memakai saldo yang sama bersamaan.
        const dompet = await q('SELECT id, nama FROM dompet WHERE keluarga_id = ? ORDER BY id FOR UPDATE', [anggota.keluarga_id]);

        const sebelum = await saldoPerDompet(anggota.keluarga_id);
        const hasil = await fungsi();
        const sesudah = await saldoPerDompet(anggota.keluarga_id);

        for (const { id, nama } of dompet) {
            if (sesudah[id] < 0 && sesudah[id] < sebelum[id]) throw new Salah(`Saldo ${nama} tidak cukup, kurang ${rupiah(-sesudah[id])}.`);
        }

        return hasil;
    });
}

async function tulis(anggota, data, id = null) {
    const { jenis } = data;
    // Kolom yang tidak cocok dengan jenisnya selalu dikosongkan.
    const isi = {
        ...data,
        kategori_id: ['masuk', 'keluar'].includes(jenis) ? data.kategori_id : null,
        dompet_tujuan_id: jenis === 'transfer' ? data.dompet_tujuan_id : null,
        target_id: jenis === 'setor' ? data.target_id : null,
    };
    if (id) await ubah('transaksi', id, isi);
    else id = await tambah('transaksi', { ...isi, keluarga_id: anggota.keluarga_id, dicatat_oleh: anggota.id });

    const { utang_id: idUtang } = await milik('transaksi', anggota, id);
    await pastikanUtangTidakLebih(idUtang);

    return id;
}

const milik = (tabel, anggota, id) => satu(`SELECT * FROM ${tabel} WHERE id = ? AND keluarga_id = ?`, [id, anggota.keluarga_id]);

/** Tagihan atau cicilan yang jatuh temponya ikut berubah oleh pembayaran ini: [tabel, baris]. */
async function yangDicicil(anggota, t) {
    if (t.tagihan_id) return ['tagihan', await milik('tagihan', anggota, t.tagihan_id)];
    const utang = t.utang_id && t.periode_tagihan ? await milik('utang', anggota, t.utang_id) : null;

    return ['utang', utang?.sisa_cicilan == null ? null : utang];
}

/** Maju ke jatuh tempo berikutnya. Pada pembayaran terakhir, tanggalnya tetap. */
async function tandaiDibayar(tabel, induk) {
    const sisa = induk.sisa_cicilan ? induk.sisa_cicilan - 1 : induk.sisa_cicilan;
    const terakhir = sisa === 0 || (tabel === 'tagihan' && !induk.berulang);

    await ubah(tabel, induk.id, {
        sisa_cicilan: sisa,
        jatuh_tempo: terakhir ? induk.jatuh_tempo : tempoBerikutnya(induk),
        ...(terakhir && tabel === 'tagihan' && { lunas_pada: sekarang() }),
    });
}

async function pastikanUtangTidakLebih(idUtang) {
    const sisa = idUtang ? await sisaUtang(idUtang) : 0;
    if (sisa < 0) throw new Salah(`Jumlahnya melebihi sisa utang sebesar ${rupiah(-sisa)}.`);
}

const ringkas = (t) => `${t.catatan || JENIS_TRANSAKSI[t.jenis]} ${rupiah(t.jumlah)}`;
