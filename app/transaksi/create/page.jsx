import { JENIS_TRANSAKSI } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';
import { hariIni } from '@/lib/tanggal';
import { FormulirTransaksi } from '../formulir';

/** Dasbor membuka formulir ini dengan ?jenis=masuk, ?jenis=transfer, dst. */
export default async function CatatTransaksi({ searchParams }) {
    const anggota = await wajibAnggota();
    const { jenis } = await searchParams;
    const boleh = Object.keys(JENIS_TRANSAKSI).includes(jenis) && !(jenis === 'transfer' && anggota.peran === 'anak');

    return <FormulirTransaksi key={jenis} anggota={anggota} transaksi={{ jenis: boleh ? jenis : 'keluar', tanggal: hariIni() }} />;
}
