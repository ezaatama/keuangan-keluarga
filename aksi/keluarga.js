'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { aksi, beriPesan, selesai } from '@/lib/aksi';
import { daftarAnggota } from '@/lib/data';
import { dalamTransaksi, q, satu, sekarang, tambah, ubah } from '@/lib/db';
import { alamat, kirimEmail } from '@/lib/email';
import { buatKeluargaBaru, tautanUndangan, undanganBerlaku } from '@/lib/keluarga';
import { HARI_UNDANGAN, JENIS_DOMPET, PERAN } from '@/lib/konstanta';
import { Salah } from '@/lib/salah';
import { bacaAnggota, batasi, cari, wajibAnggota, wajibMasuk } from '@/lib/sesi';
import { catatLog } from '@/lib/transaksi';
import { email, periksa, pilihan, teks, uang } from '@/lib/validasi';

export const buatKeluarga = aksi(async (form) => {
    const pengguna = await wajibMasuk();
    const { nama } = periksa(form, { nama: teks(100) });
    if (!(await bacaAnggota())) await buatKeluargaBaru(nama, pengguna.id);
    await selesai('/dasbor', 'Keluarga dibuat. Isi saldo awal dompet di menu Keluarga.');
});

/** Pindah keluarga. bacaAnggota() memeriksa ulang apakah pengguna memang anggotanya. */
export const pilihKeluarga = aksi(async (form) => {
    const pengguna = await wajibMasuk();
    await q('UPDATE sesi SET keluarga_id = ? WHERE id = ?', [Number(form.get('keluarga_id')) || null, pengguna.sesi_id]);
    revalidatePath('/', 'layout');
    redirect('/dasbor');
});

// ---------- Anggota ----------

export const ubahPeran = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin');
    const { peran } = periksa(form, { peran: pilihan(Object.keys(PERAN)) });
    const orang = await cariOrang(anggota, id);
    await dalamTransaksi(async () => {
        if (peran !== 'admin') await pastikanMasihAdaAdmin(anggota, id);
        await ubah('anggota_keluarga', id, { peran });
        await catatLog(anggota, `Mengubah peran ${orang.nama} menjadi ${PERAN[peran]}`);
    });
    await selesai('/keluarga', 'Peran diperbarui.');
});

export const keluarkanAnggota = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    const orang = await cariOrang(anggota, id);
    await dalamTransaksi(async () => {
        await pastikanMasihAdaAdmin(anggota, id);
        await catatLog(anggota, `Mengeluarkan ${orang.nama}`);
        await ubah('anggota_keluarga', id, { deleted_at: sekarang() });
    });
    await selesai('/keluarga', 'Anggota dikeluarkan. Catatannya tetap tersimpan.');
});

async function cariOrang(anggota, id) {
    await cari('anggota_keluarga', anggota, id);

    return (await daftarAnggota(anggota.keluarga_id)).find((a) => a.id === id) ?? redirect('/keluarga');
}

async function pastikanMasihAdaAdmin(anggota, id) {
    // Dikunci supaya dua admin tidak saling menurunkan peran di saat yang sama.
    const admin = await q("SELECT id FROM anggota_keluarga WHERE keluarga_id = ? AND peran = 'admin' AND deleted_at IS NULL FOR UPDATE", [anggota.keluarga_id]);
    if (admin.length === 1 && admin[0].id === id) throw new Salah('Keluarga harus punya minimal satu admin.');
}

// ---------- Undangan ----------

export const undang = aksi(async (form) => {
    const anggota = await wajibAnggota('admin');
    const pengguna = await wajibMasuk();
    if (!pengguna.email_verified_at) redirect('/verifikasi-email');
    await batasi(`undang:${pengguna.id}`, 10, 60);

    const data = periksa(form, { email: email(), peran: pilihan(Object.keys(PERAN)) });
    if ((await daftarAnggota(anggota.keluarga_id)).some((a) => a.email === data.email)) throw new Salah({ email: 'Orang ini sudah menjadi anggota keluarga.' });

    // Mengundang email yang sama lagi mengganti undangan lama.
    await q('DELETE FROM undangan WHERE keluarga_id = ? AND email = ?', [anggota.keluarga_id, data.email]);
    const undangan = { ...data, keluarga_id: anggota.keluarga_id, kedaluwarsa: sekarang(HARI_UNDANGAN * 86400) };
    undangan.id = await tambah('undangan', undangan);
    await catatLog(anggota, `Mengundang ${data.email}`);

    const terkirim = await kirimEmail({
        ke: data.email, judul: 'Undangan keuangan keluarga', tombol: 'Lihat undangan', url: alamat(tautanUndangan(undangan)),
        isi: `Kamu diundang bergabung ke ${anggota.nama_keluarga}. Undangan berlaku ${HARI_UNDANGAN} hari.`,
    });
    await selesai('/keluarga', terkirim ? 'Undangan dikirim.' : 'Undangan dibuat, tetapi emailnya gagal terkirim. Salin tautannya di bawah dan kirim sendiri.');
});

export const batalkanUndangan = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    await cari('undangan', anggota, id);
    await q('DELETE FROM undangan WHERE id = ?', [id]);
    await beriPesan('Undangan dibatalkan.');
});

export const terimaUndangan = aksi(async (form, id) => {
    const pengguna = await wajibMasuk();
    const undangan = await undanganBerlaku(id, form.get('ttd'));
    if (!undangan || undangan.email !== pengguna.email) redirect('/tidak-diizinkan');

    await dalamTransaksi(async () => {
        // Orang yang pernah dikeluarkan boleh bergabung lagi.
        const lama = await satu('SELECT id FROM anggota_keluarga WHERE keluarga_id = ? AND pengguna_id = ? FOR UPDATE', [undangan.keluarga_id, pengguna.id]);
        if (lama) await ubah('anggota_keluarga', lama.id, { peran: undangan.peran, deleted_at: null });
        else await tambah('anggota_keluarga', { keluarga_id: undangan.keluarga_id, pengguna_id: pengguna.id, peran: undangan.peran });
        await q('DELETE FROM undangan WHERE id = ?', [id]);
        await q('UPDATE sesi SET keluarga_id = ? WHERE id = ?', [undangan.keluarga_id, pengguna.sesi_id]);
    });
    await selesai('/dasbor', `Selamat datang di ${undangan.nama_keluarga}.`);
});

// ---------- Dompet ----------

export const simpanDompet = aksi(async (form, id) => {
    const anggota = await wajibAnggota('admin');
    if (id !== null) await cari('dompet', anggota, id);
    const data = periksa(form, { nama: teks(50), jenis: pilihan(Object.keys(JENIS_DOMPET)), saldo_awal: uang(0) });
    const anak = (await daftarAnggota(anggota.keluarga_id)).filter((a) => a.peran === 'anak' && form.getAll('anak').includes(String(a.id)));

    await dalamTransaksi(async () => {
        const idDompet = id ?? (await tambah('dompet', { ...data, keluarga_id: anggota.keluarga_id }));
        if (id !== null) await ubah('dompet', id, data);
        await q('DELETE FROM dompet_anak WHERE dompet_id = ?', [idDompet]);
        for (const a of anak) await q('INSERT INTO dompet_anak (dompet_id, anggota_id) VALUES (?, ?)', [idDompet, a.id]);
    });
    await selesai('/keluarga', 'Dompet tersimpan.');
});

export const hapusDompet = aksi(async (_, id) => {
    const anggota = await wajibAnggota('admin');
    await cari('dompet', anggota, id);
    // Termasuk transaksi yang dihapus, karena masih bisa dipulihkan.
    if (await satu('SELECT id FROM transaksi WHERE dompet_id = ? OR dompet_tujuan_id = ? LIMIT 1', [id, id])) throw new Salah('Dompet yang sudah punya transaksi tidak bisa dihapus.');
    await q('DELETE FROM dompet WHERE id = ?', [id]);
    await selesai('/keluarga', 'Dompet dihapus.');
});

// ---------- Notifikasi ----------

export const tandaiDibaca = aksi(async () => {
    const anggota = await wajibAnggota();
    await q('UPDATE notifikasi SET dibaca_pada = ? WHERE anggota_id = ? AND dibaca_pada IS NULL', [sekarang(), anggota.id]);
    revalidatePath('/', 'layout');
});
