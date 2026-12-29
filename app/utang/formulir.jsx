import { hapusUtang, simpanUtang } from '@/aksi/tagihan';
import { Kepala } from '@/components/Bagian';
import { Formulir, Hapus, Isian, IsianCicilan, Pilihan, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { JENIS_UTANG } from '@/lib/konstanta';

export function FormulirUtang({ utang }) {
    const judul = utang.id ? 'Ubah catatan utang' : 'Tambah utang atau piutang';

    return (
        <Halaman judul={judul} menu="tagihan">
            <Kepala ikon="cicilan" judul={judul} />
            <Formulir className="in sec sempit" aksi={simpanUtang.bind(null, utang.id ?? null)}>
                {!utang.id && <Pilihan nama="jenis" label="Jenis" pilihan={Object.entries(JENIS_UTANG)} />}
                <Isian nama="pihak" label="Nama pihak" nilai={utang.pihak} maxLength={100} required />
                <Isian nama="pokok" label="Pokok (Rp)" tipe="uang" ket="Kalau cicilannya sudah berjalan, isi utang yang masih tersisa saat pertama dicatat di sini." nilai={utang.pokok} required />
                <Isian nama="jatuh_tempo" label="Jatuh tempo" tipe="date" ket="Batas waktu pembayaran berikutnya." nilai={utang.jatuh_tempo} required />
                <IsianCicilan untuk={utang} ket="Contoh: cicilan 6 bulan, sudah dibayar 3, isi 3 bulan. Kosongkan jika dibayar sekaligus." />
                <TombolSimpan batal="/tagihan" />
            </Formulir>
            {utang.id && <div className="in"><Hapus aksi={hapusUtang.bind(null, utang.id)} tanya="Hapus catatan utang ini?" /></div>}
        </Halaman>
    );
}
