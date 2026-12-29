import { simpanTransaksi } from '@/aksi/transaksi';
import { Kepala } from '@/components/Bagian';
import { Formulir, Isian, Jika, Pilihan, PilihanIkon, TombolSimpan } from '@/components/Formulir';
import { pilihanDompet, TanpaDompet } from '@/components/FormulirBayar';
import { Halaman } from '@/components/Halaman';
import { daftarTarget, dompetTersedia, kategoriAktif } from '@/lib/data';
import { JENIS_TRANSAKSI } from '@/lib/konstanta';
import { ikonUntuk } from '@/lib/tampilan';
import { hariIni } from '@/lib/tanggal';

const GAMBAR_JENIS = { masuk: ['masuk', 2], keluar: ['keluar', 1], transfer: ['transfer', 0], setor: ['tabungan', 3] };

/** transaksi: baris dari database, atau { jenis, tanggal } untuk catatan baru. */
export async function FormulirTransaksi({ anggota, transaksi }) {
    const judul = transaksi.id ? 'Ubah transaksi' : 'Catat transaksi';
    const [dompet, kategori, target] = await Promise.all([dompetTersedia(anggota), kategoriAktif(anggota, transaksi.kategori_id), daftarTarget(anggota)]);

    const terkunci = transaksi.tagihan_id || transaksi.utang_id; // pembayaran tagihan dan utang tidak boleh berubah jenis
    // Transfer butuh dua dompet, setoran butuh target.
    const bisa = { transfer: anggota.peran !== 'anak' && dompet.length > 1, setor: target.length > 0 };
    const jenis = Object.keys(JENIS_TRANSAKSI).filter((j) => (terkunci ? j === transaksi.jenis : bisa[j] ?? true));
    const jenisAwal = transaksi.id || jenis.includes(transaksi.jenis) ? transaksi.jenis : 'keluar';
    const petakKategori = (j) => kategori.filter((k) => k.jenis === j).map((k) => [k.id, k.nama, ...ikonUntuk(k.nama)]);

    return (
        <Halaman judul={judul} menu="transaksi">
            <Kepala ikon="transaksi" judul={judul} />
            {dompet.length === 0 ? <TanpaDompet /> : (
                <Formulir className="in sec sempit" aksi={simpanTransaksi.bind(null, transaksi.id ?? null)} awal={{ jenis: jenisAwal }}>
                    <PilihanIkon nama="jenis" label="Jenis" pilihan={jenis.map((j) => [j, JENIS_TRANSAKSI[j], ...GAMBAR_JENIS[j]])} nilai={jenisAwal} />
                    <Isian nama="jumlah" label="Jumlah (Rp)" tipe="uang" nilai={transaksi.jumlah} required />
                    <Pilihan nama="dompet_id" label="Dompet" pilihan={pilihanDompet(dompet)} nilai={transaksi.dompet_id} />
                    <Jika isian="jenis" salahSatu={['transfer']}>
                        <Pilihan nama="dompet_tujuan_id" label="Ke dompet" pilihan={pilihanDompet(dompet)} nilai={transaksi.dompet_tujuan_id} />
                    </Jika>
                    <Jika isian="jenis" salahSatu={['keluar']}>
                        <PilihanIkon nama="kategori_id" label="Kategori" pilihan={petakKategori('keluar')} nilai={transaksi.kategori_id} />
                    </Jika>
                    <Jika isian="jenis" salahSatu={['masuk']}>
                        <PilihanIkon nama="kategori_id" label="Kategori" pilihan={petakKategori('masuk')} nilai={transaksi.kategori_id} />
                    </Jika>
                    <Jika isian="jenis" salahSatu={['setor']}>
                        <Pilihan nama="target_id" label="Untuk target" pilihan={target.map((t) => [t.id, t.nama])} nilai={transaksi.target_id} />
                    </Jika>
                    <Isian nama="tanggal" label="Tanggal" tipe="date" nilai={transaksi.tanggal} max={hariIni()} required />
                    <Isian nama="catatan" label="Catatan (boleh kosong)" nilai={transaksi.catatan} maxLength={255} />
                    <TombolSimpan batal="/transaksi" />
                </Formulir>
            )}
        </Halaman>
    );
}
