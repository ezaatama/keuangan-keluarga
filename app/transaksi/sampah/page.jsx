import Link from 'next/link';
import { BarisTransaksi } from '@/components/Baris';
import { Kepala, Kosong, PindahHalaman } from '@/components/Bagian';
import { Halaman } from '@/components/Halaman';
import { daftarTransaksi, nomorHalaman, PER_HALAMAN } from '@/lib/data';
import { HARI_BISA_DIPULIHKAN } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';

export default async function BaruDihapus({ searchParams }) {
    const anggota = await wajibAnggota();
    const halaman = nomorHalaman((await searchParams).halaman);
    const { isi, total } = await daftarTransaksi(anggota, { terhapus: true, halaman, batas: PER_HALAMAN });

    return (
        <Halaman judul="Baru dihapus" menu="transaksi">
            <Kepala ikon="transaksi" judul="Baru dihapus" ket={`Bisa dipulihkan selama ${HARI_BISA_DIPULIHKAN} hari, lalu hilang permanen.`}><Link className="alt" href="/transaksi">Kembali</Link></Kepala>
            <div className="in sec">
                <h2 className="sr">Daftar transaksi</h2>
                {isi.map((t) => <BarisTransaksi key={t.id} t={t} anggota={anggota} aksi="pulihkan" />)}
                {isi.length === 0 && <Kosong>Tidak ada transaksi yang baru dihapus.</Kosong>}
                <PindahHalaman halaman={halaman} total={total} perHalaman={PER_HALAMAN} alamat={(n) => `/transaksi/sampah?halaman=${n}`} />
            </div>
        </Halaman>
    );
}
