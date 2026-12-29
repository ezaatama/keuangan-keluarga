import { hapusKategori, simpanKategori } from '@/aksi/anggaran';
import { Kepala } from '@/components/Bagian';
import { Formulir, Hapus, Isian, Jika, Pilihan, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { hariIni, teksBulan } from '@/lib/tanggal';

export function FormulirKategori({ kategori, batas }) {
    const judul = kategori.id ? `Ubah ${kategori.nama}` : 'Tambah kategori';

    return (
        <Halaman judul={judul} menu="anggaran">
            <Kepala ikon="anggaran" judul={judul} />
            <Formulir className="in sec sempit" aksi={simpanKategori.bind(null, kategori.id ?? null)} awal={{ jenis: kategori.jenis }}>
                <Isian nama="nama" label="Nama kategori" nilai={kategori.nama} maxLength={50} required />
                {!kategori.id && <Pilihan nama="jenis" label="Jenis" pilihan={[['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']]} />}
                <Jika isian="jenis" salahSatu={['keluar']}>
                    <Isian nama="batas" label="Batas per bulan (Rp), kosongkan untuk tanpa batas" tipe="uang" nilai={batas || ''} ket={`Berlaku mulai ${teksBulan(hariIni())} sampai kamu mengubahnya.`} />
                </Jika>
                <TombolSimpan batal="/anggaran" />
            </Formulir>
            {kategori.id && !kategori.kode && (
                <div className="in"><Hapus aksi={hapusKategori.bind(null, kategori.id)} tanya="Hapus kategori ini? Kategori yang sudah dipakai akan diarsipkan.">Hapus atau arsipkan</Hapus></div>
            )}
        </Halaman>
    );
}
