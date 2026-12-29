import { batasPerKategori } from '@/lib/hitung';
import { cari, wajibAnggota } from '@/lib/sesi';
import { bulanIni } from '@/lib/tanggal';
import { FormulirKategori } from '../../formulir';

export default async function UbahKategori({ params }) {
    const anggota = await wajibAnggota('admin');
    const kategori = await cari('kategori', anggota, (await params).id);

    return <FormulirKategori kategori={kategori} batas={(await batasPerKategori(anggota.keluarga_id, bulanIni()))[kategori.id]} />;
}
