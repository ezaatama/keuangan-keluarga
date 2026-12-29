import Link from 'next/link';
import { redirect } from 'next/navigation';
import { masuk } from '@/aksi/akun';
import { Centang, Formulir, Isian, Tombol } from '@/components/Formulir';
import { HalamanAuth } from '@/components/Halaman';
import { bacaPengguna } from '@/lib/sesi';

export default async function Masuk({ searchParams }) {
    if (await bacaPengguna()) redirect('/dasbor');
    const { ke = '' } = await searchParams; // tautan undangan, supaya kembali ke sana setelah masuk

    return (
        <HalamanAuth judul="Masuk" ket="Lanjutkan mencatat bersama keluargamu.">
            <Formulir className="auth-form" aksi={masuk}>
                <input type="hidden" name="ke" value={ke} />
                <Isian nama="email" label="Email" tipe="email" autoComplete="username" required autoFocus />
                <Isian nama="password" label="Kata sandi" tipe="password" autoComplete="current-password" required />
                <div className="row sp">
                    <Centang nama="ingat">Ingat saya</Centang>
                    <Link className="txt" href="/lupa-sandi">Lupa kata sandi?</Link>
                </div>
                <Tombol>Masuk</Tombol>
            </Formulir>
            <p className="auth-pindah">Belum punya akun? <Link href={`/daftar${ke && `?ke=${encodeURIComponent(ke)}`}`}>Daftar</Link></p>
        </HalamanAuth>
    );
}
