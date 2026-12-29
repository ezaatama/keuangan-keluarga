import { hapusTarget, simpanTarget } from '@/aksi/tabungan';
import { Kepala } from '@/components/Bagian';
import { Formulir, Hapus, Isian, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';

export function FormulirTarget({ target }) {
    const judul = target.id ? 'Ubah target' : 'Tambah target';

    return (
        <Halaman judul={judul} menu="tabungan">
            <Kepala ikon="tabungan" judul={judul} />
            <Formulir className="in sec sempit" aksi={simpanTarget.bind(null, target.id ?? null)}>
                <Isian nama="nama" label="Nama target" nilai={target.nama} maxLength={100} required />
                <Isian nama="nilai_target" label="Nilai target (Rp)" tipe="uang" nilai={target.nilai_target} required />
                <Isian nama="tenggat" label="Tenggat" tipe="date" nilai={target.tenggat} required />
                <TombolSimpan batal="/tabungan" />
            </Formulir>
            {target.id && <div className="in"><Hapus aksi={hapusTarget.bind(null, target.id)} tanya="Hapus target ini?" /></div>}
        </Halaman>
    );
}
