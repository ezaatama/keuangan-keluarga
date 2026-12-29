import { cari, wajibAnggota } from '@/lib/sesi';
import { FormulirDompet } from '../../formulir';

export default async function UbahDompet({ params }) {
    const anggota = await wajibAnggota('admin');

    return <FormulirDompet anggota={anggota} dompet={await cari('dompet', anggota, (await params).id)} />;
}
