import { wajibAnggota } from '@/lib/sesi';
import { FormulirKategori } from '../formulir';

export default async function TambahKategori() {
    await wajibAnggota('admin');

    return <FormulirKategori kategori={{ jenis: 'keluar' }} />;
}
