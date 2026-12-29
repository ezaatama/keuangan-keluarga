import { wajibAnggota } from '@/lib/sesi';
import { hariIni, tambahBulan } from '@/lib/tanggal';
import { FormulirTarget } from '../formulir';

export default async function TambahTarget() {
    await wajibAnggota('admin', 'anggota');

    return <FormulirTarget target={{ tenggat: tambahBulan(hariIni(), 12) }} />;
}
