import Link from 'next/link';
import { Kepala } from '@/components/Bagian';
import { Halaman } from '@/components/Halaman';

export default function TidakDitemukan() {
    return (
        <Halaman judul="Tidak ditemukan">
            <Kepala judul="Tidak ditemukan" ket="Halaman atau datanya tidak ada."><Link className="btn" href="/dasbor">Ke dasbor</Link></Kepala>
        </Halaman>
    );
}
