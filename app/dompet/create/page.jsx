import { wajibAnggota } from '@/lib/sesi';
import { FormulirDompet } from '../formulir';

export default async function TambahDompet() {
    return <FormulirDompet anggota={await wajibAnggota('admin')} dompet={{ jenis: 'tunai', saldo_awal: 0 }} />;
}
