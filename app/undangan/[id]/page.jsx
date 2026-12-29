import Link from 'next/link';
import { redirect } from 'next/navigation';
import { terimaUndangan } from '@/aksi/keluarga';
import { Kepala } from '@/components/Bagian';
import { Formulir, Tombol } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { undanganBerlaku } from '@/lib/keluarga';
import { PERAN } from '@/lib/konstanta';
import { bacaPengguna } from '@/lib/sesi';

/** Dibuka dari tautan email, boleh sebelum masuk. */
export default async function LihatUndangan({ params, searchParams }) {
    const { id } = await params;
    const { ttd = '' } = await searchParams;
    const undangan = (await undanganBerlaku(id, ttd)) ?? redirect('/tidak-diizinkan');
    const pengguna = await bacaPengguna();
    const ke = encodeURIComponent(`/undangan/${undangan.id}?ttd=${ttd}`); // kembali ke sini setelah masuk

    return (
        <Halaman judul="Undangan">
            <Kepala ikon="keluarga" judul={`Bergabung ke ${undangan.nama_keluarga}`} ket={`Sebagai ${PERAN[undangan.peran]}, untuk ${undangan.email}.`} />
            <div className="in sec sempit">
                {!pengguna && (
                    <>
                        <p>Masuk atau daftar dengan email <b>{undangan.email}</b> untuk menerima undangan.</p>
                        <div className="row">
                            <Link className="btn" href={`/daftar?ke=${ke}`}>Daftar</Link>
                            <Link className="alt" href={`/masuk?ke=${ke}`}>Sudah punya akun</Link>
                        </div>
                    </>
                )}
                {pengguna?.email === undangan.email && (
                    <Formulir aksi={terimaUndangan.bind(null, undangan.id)}><input type="hidden" name="ttd" value={ttd} /><Tombol>Terima undangan</Tombol></Formulir>
                )}
                {pengguna && pengguna.email !== undangan.email && (
                    <p>Kamu masuk sebagai {pengguna.email}. Keluar dulu, lalu buka lagi tautan ini dengan email yang diundang.</p>
                )}
            </div>
        </Halaman>
    );
}
