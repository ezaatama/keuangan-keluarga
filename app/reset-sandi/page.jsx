import { resetSandi } from '@/aksi/akun';
import { Formulir, Isian, Tombol } from '@/components/Formulir';
import { HalamanAuth } from '@/components/Halaman';

/** Dibuka dari tautan email. Tanda tangannya diperiksa saat disimpan. */
export default async function ResetSandi({ searchParams }) {
    const { id, sampai, ttd } = await searchParams;

    return (
        <HalamanAuth judul="Kata sandi baru">
            <Formulir className="auth-form" aksi={resetSandi}>
                <input type="hidden" name="id" value={id ?? ''} />
                <input type="hidden" name="sampai" value={sampai ?? ''} />
                <input type="hidden" name="ttd" value={ttd ?? ''} />
                <Isian nama="password" label="Kata sandi baru" tipe="password" ket="Minimal 8 karakter." autoComplete="new-password" minLength={8} required autoFocus />
                <Isian nama="password_confirmation" label="Ulangi kata sandi" tipe="password" autoComplete="new-password" required />
                <Tombol>Simpan</Tombol>
            </Formulir>
        </HalamanAuth>
    );
}
