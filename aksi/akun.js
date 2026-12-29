'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { aksi, beriPesan, selesai } from '@/lib/aksi';
import { dalamTransaksi, q, satu, sekarang, tambah, ubah } from '@/lib/db';
import { alamat, kirimEmail } from '@/lib/email';
import { Salah } from '@/lib/salah';
import { akhiriSesi, batasi, ip, mulaiSesi, wajibMasuk } from '@/lib/sesi';
import { tandaCocok, tandaTangani } from '@/lib/tanda';
import { email, periksa, sandiBaru, teks } from '@/lib/validasi';

// Awalan $2y$ supaya kata sandinya juga bisa dibaca versi Laravel. Isinya sama persis dengan $2b$.
const acak = async (sandi) => (await bcrypt.hash(sandi, 12)).replace(/^\$2b\$/, '$2y$');
// Dibandingkan saat email tidak terdaftar, supaya lamanya jawaban tidak membocorkan email mana yang terdaftar.
const SANDI_PALSU = '$2y$12$C2zOj8OG6xHOEttXaen4YOoTre6MQapS.qEp2VyauiYfPJ4j6HoBm';

const dalamSatuJam = () => Date.now() + 3600_000;

/** Hanya alamat di website ini, supaya tautan masuk tidak bisa dipakai mengarahkan orang ke situs lain. */
const tujuanAman = (ke) => (typeof ke === 'string' && /^\/[^/\\]/.test(ke) ? ke : '/dasbor');

export const daftar = aksi(async (form) => {
    await batasi(`daftar:${await ip()}`, 10, 3600);
    const data = periksa(form, {
        nama: teks(100),
        email: email(),
        password: sandiBaru(form),
        setuju: (isi) => {
            if (isi !== '1') throw 'Kebijakan privasi harus disetujui.';
        },
    });
    if (await satu('SELECT id FROM pengguna WHERE email = ?', [data.email])) throw new Salah({ email: 'Email ini sudah terdaftar.' });

    const id = await tambah('pengguna', { nama: data.nama, email: data.email, password: await acak(data.password) });
    await kirimVerifikasi({ id, email: data.email });
    await mulaiSesi(id);
    // Pengguna baru tanpa keluarga akan diarahkan dasbor ke halaman "Buat keluarga".
    redirect(tujuanAman(form.get('ke')));
});

export const masuk = aksi(async (form) => {
    const data = periksa(form, { email: email() });
    const sandi = String(form.get('password') ?? '');
    if (!sandi) throw new Salah({ password: 'Kata sandi belum diisi.' });
    await batasi(`masuk:${data.email}:${await ip()}`, 5, 60, 'email');

    const pengguna = await satu('SELECT id, password FROM pengguna WHERE email = ? AND dinonaktifkan_pada IS NULL', [data.email]);
    const benar = await bcrypt.compare(sandi, pengguna?.password ?? SANDI_PALSU);
    if (!pengguna || !benar) throw new Salah({ email: 'Email atau kata sandi salah.' });

    await mulaiSesi(pengguna.id, form.get('ingat') === '1');
    redirect(tujuanAman(form.get('ke')));
});

export const keluar = aksi(async () => {
    await akhiriSesi();
    redirect('/masuk');
});

export const kirimUlangVerifikasi = aksi(async () => {
    const pengguna = await wajibMasuk();
    await batasi(`verifikasi:${pengguna.id}`, 3, 60);
    if (!pengguna.email_verified_at && !(await kirimVerifikasi(pengguna))) throw new Salah('Email gagal terkirim. Coba lagi beberapa saat lagi.');
    await beriPesan('Tautan verifikasi dikirim ulang.');
});

function kirimVerifikasi({ id, email: ke }) {
    const sampai = dalamSatuJam();

    return kirimEmail({
        ke, judul: 'Verifikasi email kamu', tombol: 'Verifikasi email',
        isi: 'Tekan tombol di bawah untuk memastikan email ini milikmu. Tautan berlaku 60 menit. Abaikan email ini jika kamu tidak merasa mendaftar.',
        url: alamat(`/verifikasi-email/cek?${new URLSearchParams({ id, sampai, ttd: tandaTangani('verifikasi', id, ke, sampai) })}`),
    });
}

export const lupaSandi = aksi(async (form) => {
    await batasi(`lupa:${await ip()}`, 5, 60);
    const { email: ke } = periksa(form, { email: email() });
    const pengguna = await satu('SELECT id, password FROM pengguna WHERE email = ? AND dinonaktifkan_pada IS NULL', [ke]);
    if (pengguna) {
        const sampai = dalamSatuJam();
        await kirimEmail({
            ke, judul: 'Atur ulang kata sandi', tombol: 'Atur ulang kata sandi',
            isi: 'Ada permintaan untuk mengatur ulang kata sandi akunmu. Tautan berlaku 60 menit. Abaikan email ini jika kamu tidak memintanya.',
            // Sandi lama ikut ditandatangani, jadi tautan mati sendiri setelah sandinya diganti.
            url: alamat(`/reset-sandi?${new URLSearchParams({ id: pengguna.id, sampai, ttd: tandaTangani('reset', pengguna.id, sampai, pengguna.password) })}`),
        });
    }
    // Pesannya selalu sama supaya orang lain tidak bisa menebak email yang terdaftar.
    await selesai('/masuk', 'Jika email itu terdaftar, tautan sudah dikirim.');
});

export const resetSandi = aksi(async (form) => {
    await batasi(`reset:${await ip()}`, 5, 60);
    const { password } = periksa(form, { password: sandiBaru(form) });
    const sampai = Number(form.get('sampai'));
    const pengguna = await satu('SELECT id, password FROM pengguna WHERE id = ?', [Number(form.get('id')) || 0]);
    if (!pengguna || !(sampai > Date.now()) || !tandaCocok(form.get('ttd'), 'reset', pengguna.id, sampai, pengguna.password)) {
        throw new Salah('Tautan tidak berlaku lagi. Minta tautan baru di halaman Lupa kata sandi.');
    }

    await ubah('pengguna', pengguna.id, { password: await acak(password) });
    await q('DELETE FROM sesi WHERE pengguna_id = ?', [pengguna.id]);
    await selesai('/masuk', 'Kata sandi diganti. Silakan masuk.');
});

export const hapusAkun = aksi(async (form) => {
    const pengguna = await wajibMasuk();
    await batasi(`hapus-akun:${pengguna.id}`, 5, 60);
    const { password } = await satu('SELECT password FROM pengguna WHERE id = ?', [pengguna.id]);
    if (!(await bcrypt.compare(String(form.get('password') ?? ''), password))) throw new Salah({ password: 'Kata sandi salah.' });

    await dalamTransaksi(async () => {
        const keanggotaan = await q(
            'SELECT a.id, a.peran, a.keluarga_id, k.nama FROM anggota_keluarga a JOIN keluarga k ON k.id = a.keluarga_id WHERE a.pengguna_id = ? AND a.deleted_at IS NULL',
            [pengguna.id],
        );
        for (const a of keanggotaan) {
            const lain = await q('SELECT id, peran FROM anggota_keluarga WHERE keluarga_id = ? AND id <> ? AND deleted_at IS NULL FOR UPDATE', [a.keluarga_id, a.id]);
            if (lain.length === 0) {
                // Orang terakhir: seluruh data keluarga ikut dihapus. Transaksi dan tagihan harus lebih dulu
                // karena keduanya menunjuk ke dompet dan kategori.
                await q('DELETE FROM transaksi WHERE keluarga_id = ?', [a.keluarga_id]);
                await q('DELETE FROM tagihan WHERE keluarga_id = ?', [a.keluarga_id]);
                await q('DELETE FROM keluarga WHERE id = ?', [a.keluarga_id]);
            } else if (a.peran === 'admin' && !lain.some((l) => l.peran === 'admin')) {
                throw new Salah(`Kamu satu-satunya admin di ${a.nama}. Jadikan orang lain admin dulu.`);
            } else {
                await ubah('anggota_keluarga', a.id, { deleted_at: sekarang() });
            }
        }
        await q('DELETE FROM undangan WHERE email = ?', [pengguna.email]);
        await q('DELETE FROM pengguna WHERE id = ?', [pengguna.id]); // sesinya ikut terhapus
    });
    await akhiriSesi();
    await selesai('/masuk', 'Akun dihapus.');
});
