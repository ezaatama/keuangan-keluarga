import { redirect } from 'next/navigation';
import { buatKeluarga } from '@/aksi/keluarga';
import { Kepala } from '@/components/Bagian';
import { Formulir, Isian, Tombol } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { bacaAnggota, wajibMasuk } from '@/lib/sesi';

/** Untuk pengguna yang belum punya keluarga. */
export default async function BuatKeluarga() {
    await wajibMasuk();
    if (await bacaAnggota()) redirect('/dasbor');

    return (
        <Halaman judul="Buat keluarga">
            <Kepala ikon="rumah" judul="Buat keluarga" ket="Kamu menjadi admin pertama dan bisa mengundang yang lain." />
            <Formulir className="in sec sempit" aksi={buatKeluarga}>
                <Isian nama="nama" label="Nama keluarga" maxLength={100} placeholder="Keluarga Pratama" required autoFocus />
                <Tombol>Buat keluarga</Tombol>
                <p className="soft">Diundang ke keluarga yang sudah ada? Buka tautan di email undangan, jangan buat keluarga baru.</p>
            </Formulir>
        </Halaman>
    );
}
