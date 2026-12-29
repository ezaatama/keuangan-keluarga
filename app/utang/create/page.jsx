import { wajibAnggota } from '@/lib/sesi';
import { hariIni, tambahBulan } from '@/lib/tanggal';
import { FormulirUtang } from '../formulir';

export default async function TambahUtang() {
    await wajibAnggota('admin');

    return <FormulirUtang utang={{ jatuh_tempo: tambahBulan(hariIni(), 1) }} />;
}
