import Link from 'next/link';
import { redirect } from 'next/navigation';
import { daftar } from '@/aksi/akun';
import { Centang, Formulir, Isian, Tombol } from '@/components/Formulir';
import { HalamanAuth } from '@/components/Halaman';
import { bacaPengguna } from '@/lib/sesi';

export default async function Daftar({ searchParams }) {
    if (await bacaPengguna()) redirect('/dasbor');
    const { ke = '' } = await searchParams;

    return (
        <HalamanAuth judul="Daftar" ket="Buat akunmu dulu, lalu undang anggota keluarga.">
            <Formulir className="auth-form" aksi={daftar}>
                <input type="hidden" name="ke" value={ke} />
                <Isian nama="nama" label="Nama" ket="Nama ini yang dilihat keluargamu di setiap catatan." autoComplete="name" maxLength={100} required autoFocus />
                <Isian nama="email" label="Email" tipe="email" autoComplete="username" required />
                <Isian nama="password" label="Kata sandi" tipe="password" ket="Minimal 8 karakter." autoComplete="new-password" minLength={8} required />
                <Isian nama="password_confirmation" label="Ulangi kata sandi" tipe="password" autoComplete="new-password" required />
                <Centang nama="setuju" required>Saya menyetujui <a href="/privasi" target="_blank">kebijakan privasi</a></Centang>
                <Tombol>Buat akun</Tombol>
            </Formulir>
            <p className="auth-pindah">Sudah punya akun? <Link href={`/masuk${ke && `?ke=${encodeURIComponent(ke)}`}`}>Masuk</Link></p>
        </HalamanAuth>
    );
}
