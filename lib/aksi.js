import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Salah } from './salah.js';

/**
 * Membungkus fungsi formulir. Fungsinya menerima (form, ...id), dan Salah yang dilempar menjadi pesan di formulir.
 * Di komponen: <Formulir aksi={simpanDompet}> atau <Formulir aksi={simpanDompet.bind(null, id)}>
 */
export const aksi = (fungsi) => async (...masukan) => {
    const form = masukan.at(-1);
    const id = masukan.slice(0, -2).map((nilai) => (nilai === null ? null : Number(nilai) || 0));
    try {
        return (await fungsi(form, ...id)) ?? {};
    } catch (kesalahan) {
        if (kesalahan instanceof Salah) return { salah: kesalahan.salah };
        throw kesalahan;
    }
};

/** Menampilkan pesan berhasil sekali, dan membuat semua halaman membaca data terbaru. */
export async function beriPesan(teks, urungkan = null) {
    // base64url: Next.js membaca cookie dua kali saat pindah halaman, dan tanda % di teks biasa membuatnya gagal.
    (await cookies()).set('pesan', Buffer.from(JSON.stringify({ teks, urungkan })).toString('base64url'), { path: '/', maxAge: 15, sameSite: 'lax' });
    revalidatePath('/', 'layout');
}

export async function selesai(tujuan, teks) {
    await beriPesan(teks);
    redirect(tujuan);
}
