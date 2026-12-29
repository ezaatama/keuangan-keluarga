import Link from 'next/link';
import { hapusAkun } from '@/aksi/akun';
import { Kepala } from '@/components/Bagian';
import { Formulir, Isian, Tombol } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { wajibMasuk } from '@/lib/sesi';

/** Hak pengguna atas data pribadinya (UU PDP): unduh dan hapus akun. */
export default async function Akun() {
    const pengguna = await wajibMasuk();

    return (
        <Halaman judul="Akun">
            <Kepala judul={pengguna.nama} ket={pengguna.email}><Link className="alt" href="/dasbor">Ke dasbor</Link></Kepala>
            <div className="in sec two">
                <section className="teks">
                    <h2>Data saya</h2>
                    <p>Unduh data akun dan semua transaksi yang kamu catat, dalam format JSON.</p>
                    <div><a className="alt" href="/akun/ekspor">Unduh data saya</a></div>
                </section>
                <section>
                    <Formulir className="teks" aksi={hapusAkun} tanya="Hapus akun secara permanen? Ini tidak bisa dibatalkan.">
                        <h2>Hapus akun</h2>
                        <p>Akunmu dihapus permanen. Jika kamu anggota terakhir, seluruh catatan keluarga ikut terhapus. Jika tidak, catatanmu tetap ada atas nama &quot;Mantan anggota&quot;.</p>
                        <Isian nama="password" label="Kata sandi" tipe="password" autoComplete="current-password" required />
                        <div><Tombol kelas="alt">Hapus akun</Tombol></div>
                    </Formulir>
                </section>
            </div>
        </Halaman>
    );
}
