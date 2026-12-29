import { redirect } from 'next/navigation';
import { beriPesan } from '@/lib/aksi';
import { satu, sekarang, ubah } from '@/lib/db';
import { tandaCocok } from '@/lib/tanda';

/** Tautan di email verifikasi. Tidak perlu masuk dulu, jadi bisa dibuka dari perangkat lain. */
export async function GET(request) {
    const { id, sampai, ttd } = Object.fromEntries(new URL(request.url).searchParams);
    const pengguna = await satu('SELECT id, email, email_verified_at FROM pengguna WHERE id = ?', [Number(id) || 0]);
    if (!pengguna || !(Number(sampai) > Date.now()) || !tandaCocok(ttd, 'verifikasi', pengguna.id, pengguna.email, sampai)) redirect('/tidak-diizinkan');

    if (!pengguna.email_verified_at) await ubah('pengguna', pengguna.id, { email_verified_at: sekarang() });
    await beriPesan('Email sudah terverifikasi.');
    redirect('/dasbor');
}
