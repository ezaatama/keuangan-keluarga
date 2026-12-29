import Link from 'next/link';
import { lupaSandi } from '@/aksi/akun';
import { Formulir, Isian, Tombol } from '@/components/Formulir';
import { HalamanAuth } from '@/components/Halaman';

export default function LupaSandi() {
    return (
        <HalamanAuth judul="Lupa kata sandi" ket="Tulis emailmu. Kami kirim tautan untuk membuat kata sandi baru.">
            <Formulir className="auth-form" aksi={lupaSandi}>
                <Isian nama="email" label="Email" tipe="email" autoComplete="username" required autoFocus />
                <Tombol>Kirim tautan</Tombol>
            </Formulir>
            <p className="auth-pindah">Sudah ingat? <Link href="/masuk">Masuk</Link></p>
        </HalamanAuth>
    );
}
