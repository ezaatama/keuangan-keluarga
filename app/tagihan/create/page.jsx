import { wajibAnggota } from '@/lib/sesi';
import { hariIni, tambahHari } from '@/lib/tanggal';
import { FormulirTagihan } from '../formulir';

export default async function TambahTagihan() {
    const anggota = await wajibAnggota('admin');

    return <FormulirTagihan anggota={anggota} tagihan={{ jatuh_tempo: tambahHari(hariIni(), 7), berulang: 1 }} />;
}
