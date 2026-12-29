import Link from 'next/link';
import { kirimUlangVerifikasi } from '@/aksi/akun';
import { Kepala } from '@/components/Bagian';
import { Formulir, Tombol } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { wajibMasuk } from '@/lib/sesi';

export default async function VerifikasiEmail() {
    const pengguna = await wajibMasuk();

    return (
        <Halaman judul="Verifikasi email">
            <Kepala judul="Verifikasi email" ket="Email harus terverifikasi sebelum kamu bisa mengundang anggota." />
            {pengguna.email_verified_at ? (
                <div className="in sec sempit"><p>Email <b>{pengguna.email}</b> sudah terverifikasi.</p><div className="row"><Link className="btn" href="/dasbor">Ke dasbor</Link></div></div>
            ) : (
                <Formulir className="in sec sempit" aksi={kirimUlangVerifikasi}>
                    <p>Buka tautan yang kami kirim ke <b>{pengguna.email}</b>. Belum masuk? Periksa folder spam atau kirim ulang.</p>
                    <div className="row">
                        <Tombol>Kirim ulang</Tombol>
                        <Link className="alt" href="/dasbor">Ke dasbor</Link>
                    </div>
                </Formulir>
            )}
        </Halaman>
    );
}
