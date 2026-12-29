import { notFound } from 'next/navigation';
import { keluarkanAnggota, ubahPeran } from '@/aksi/keluarga';
import { Kepala } from '@/components/Bagian';
import { Formulir, Hapus, Pilihan, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { daftarAnggota } from '@/lib/data';
import { PERAN } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';

export default async function UbahAnggota({ params }) {
    const anggota = await wajibAnggota('admin');
    const { id } = await params;
    const orang = (await daftarAnggota(anggota.keluarga_id)).find((a) => String(a.id) === id) ?? notFound();

    return (
        <Halaman judul="Ubah anggota" menu="keluarga">
            <Kepala ikon="keluarga" judul={orang.nama} />
            <Formulir className="in sec sempit" aksi={ubahPeran.bind(null, orang.id)}>
                <Pilihan nama="peran" label="Peran" pilihan={Object.entries(PERAN)} nilai={orang.peran} />
                <TombolSimpan batal="/keluarga" />
            </Formulir>
            <div className="in"><Hapus aksi={keluarkanAnggota.bind(null, orang.id)} tanya="Keluarkan anggota ini? Catatannya tetap tersimpan.">Keluarkan dari keluarga</Hapus></div>
        </Halaman>
    );
}
