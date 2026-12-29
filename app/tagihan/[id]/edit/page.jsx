import { cari, wajibAnggota } from '@/lib/sesi';
import { FormulirTagihan } from '../../formulir';

export default async function UbahTagihan({ params }) {
    const anggota = await wajibAnggota('admin');

    return <FormulirTagihan anggota={anggota} tagihan={await cari('tagihan', anggota, (await params).id)} />;
}
