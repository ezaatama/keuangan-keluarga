import { cariTransaksi, wajibAnggota } from '@/lib/sesi';
import { FormulirTransaksi } from '../../formulir';

export default async function UbahTransaksi({ params }) {
    const anggota = await wajibAnggota();

    return <FormulirTransaksi anggota={anggota} transaksi={await cariTransaksi(anggota, (await params).id)} />;
}
