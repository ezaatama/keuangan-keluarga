import { cari, wajibAnggota } from '@/lib/sesi';
import { FormulirUtang } from '../../formulir';

export default async function UbahUtang({ params }) {
    const anggota = await wajibAnggota('admin');

    return <FormulirUtang utang={await cari('utang', anggota, (await params).id)} />;
}
