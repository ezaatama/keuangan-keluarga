import Link from 'next/link';
import { Kepala } from '@/components/Bagian';
import { Halaman } from '@/components/Halaman';

export default function TidakDiizinkan() {
    return (
        <Halaman judul="Tidak diizinkan">
            <Kepala judul="Tidak diizinkan" ket="Halaman ini tidak tersedia untuk peranmu, atau tautannya sudah kedaluwarsa."><Link className="btn" href="/dasbor">Ke dasbor</Link></Kepala>
        </Halaman>
    );
}
