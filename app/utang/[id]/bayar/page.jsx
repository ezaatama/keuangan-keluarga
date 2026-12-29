import { bayarUtang } from '@/aksi/tagihan';
import { FormulirBayar } from '@/components/FormulirBayar';
import { cari, wajibAnggota } from '@/lib/sesi';
import { sisaUtang } from '@/lib/transaksi';

export default async function BayarUtang({ params }) {
    const anggota = await wajibAnggota('admin', 'anggota');
    const utang = await cari('utang', anggota, (await params).id);
    const kitaBerutang = utang.jenis === 'utang';
    // Saran: sisa utang dibagi rata ke sisa cicilan. Tetap bisa diubah.
    const saran = utang.sisa_cicilan ? Math.ceil((await sisaUtang(utang.id)) / utang.sisa_cicilan) : '';

    return (
        <FormulirBayar
            anggota={anggota} menu="tagihan" aksi={bayarUtang.bind(null, utang.id)} jumlah={saran}
            judul={`${kitaBerutang ? 'Bayar cicilan ke' : 'Terima dari'} ${utang.pihak}`}
            ikon={kitaBerutang ? 'keluar' : 'masuk'}
            labelDompet={kitaBerutang ? 'Dari dompet' : 'Masuk ke dompet'}
        />
    );
}
