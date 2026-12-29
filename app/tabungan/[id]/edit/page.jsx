import { cari, wajibAnggota } from '@/lib/sesi';
import { FormulirTarget } from '../../formulir';

export default async function UbahTarget({ params }) {
    const anggota = await wajibAnggota('admin', 'anggota');

    return <FormulirTarget target={await cari('target_tabungan', anggota, (await params).id)} />;
}
