import { setor } from '@/aksi/tabungan';
import { FormulirBayar } from '@/components/FormulirBayar';
import { cari, wajibAnggota } from '@/lib/sesi';

export default async function SetorTabungan({ params }) {
    const anggota = await wajibAnggota();
    const target = await cari('target_tabungan', anggota, (await params).id);

    return <FormulirBayar anggota={anggota} judul={`Setor ke ${target.nama}`} menu="tabungan" ikon="tabungan" aksi={setor.bind(null, target.id)} />;
}
