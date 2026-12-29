import { bayarTagihan } from '@/aksi/tagihan';
import { FormulirBayar } from '@/components/FormulirBayar';
import { cari, wajibAnggota } from '@/lib/sesi';

export default async function BayarTagihan({ params }) {
    const anggota = await wajibAnggota('admin', 'anggota');
    const tagihan = await cari('tagihan', anggota, (await params).id);

    return <FormulirBayar anggota={anggota} judul={`Bayar ${tagihan.nama}`} menu="tagihan" aksi={bayarTagihan.bind(null, tagihan.id)} jumlah={tagihan.jumlah} periode={tagihan.jatuh_tempo} />;
}
