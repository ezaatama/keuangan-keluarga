import { hapusTagihan, simpanTagihan } from '@/aksi/tagihan';
import { Kepala } from '@/components/Bagian';
import { Formulir, Hapus, Isian, IsianCicilan, Jika, Pilihan, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { kategoriAktif } from '@/lib/data';

export async function FormulirTagihan({ anggota, tagihan }) {
    const judul = tagihan.id ? 'Ubah tagihan' : 'Tambah tagihan';
    const kategori = (await kategoriAktif(anggota)).filter((k) => k.jenis === 'keluar');

    return (
        <Halaman judul={judul} menu="tagihan">
            <Kepala ikon="tagihan" judul={judul} />
            <Formulir className="in sec sempit" aksi={simpanTagihan.bind(null, tagihan.id ?? null)} awal={{ berulang: String(tagihan.berulang) }}>
                <Isian nama="nama" label="Nama tagihan" nilai={tagihan.nama} maxLength={100} required />
                <Isian nama="jumlah" label="Jumlah (Rp)" tipe="uang" nilai={tagihan.jumlah} required />
                <Isian nama="jatuh_tempo" label="Jatuh tempo" tipe="date" ket="Batas waktu pembayaran berikutnya." nilai={tagihan.jatuh_tempo} required />
                <Pilihan nama="berulang" label="Berulang" pilihan={[[1, 'Setiap bulan'], [0, 'Sekali saja']]} nilai={tagihan.berulang} />
                <Jika isian="berulang" salahSatu={['1']}>
                    <IsianCicilan untuk={tagihan} ket="Contoh: cicilan 6 bulan, sudah dibayar 3, isi 3 bulan. Kosongkan untuk tagihan rutin seperti listrik." />
                </Jika>
                <Pilihan nama="kategori_id" label="Kategori" pilihan={kategori.map((k) => [k.id, k.nama])} nilai={tagihan.kategori_id} />
                <TombolSimpan batal="/tagihan" />
            </Formulir>
            {tagihan.id && <div className="in"><Hapus aksi={hapusTagihan.bind(null, tagihan.id)} tanya="Hapus tagihan ini? Catatan pembayarannya tetap ada." /></div>}
        </Halaman>
    );
}
