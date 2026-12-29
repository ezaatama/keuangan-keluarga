import { hapusDompet, simpanDompet } from '@/aksi/keluarga';
import { Kepala } from '@/components/Bagian';
import { Centang, Formulir, Hapus, Isian, Pilihan, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { daftarAnggota } from '@/lib/data';
import { q } from '@/lib/db';
import { JENIS_DOMPET } from '@/lib/konstanta';

export async function FormulirDompet({ anggota, dompet }) {
    const judul = dompet.id ? 'Ubah dompet' : 'Tambah dompet';
    const anak = (await daftarAnggota(anggota.keluarga_id)).filter((a) => a.peran === 'anak');
    const terpilih = (await q('SELECT anggota_id FROM dompet_anak WHERE dompet_id = ?', [dompet.id ?? 0])).map((b) => b.anggota_id);

    return (
        <Halaman judul={judul} menu="keluarga">
            <Kepala ikon="tunai" judul={judul} />
            <Formulir className="in sec sempit" aksi={simpanDompet.bind(null, dompet.id ?? null)}>
                <Isian nama="nama" label="Nama dompet" nilai={dompet.nama} maxLength={50} required />
                <Pilihan nama="jenis" label="Jenis" pilihan={Object.entries(JENIS_DOMPET)} nilai={dompet.jenis} />
                <Isian nama="saldo_awal" label="Saldo awal (Rp)" tipe="uang" nilai={dompet.saldo_awal} required />
                {anak.length > 0 && (
                    <fieldset>
                        <legend>Bagikan ke anak</legend>
                        {anak.map((a) => <Centang key={a.id} nama="anak" nilai={a.id} defaultChecked={terpilih.includes(a.id)}>{a.nama}</Centang>)}
                    </fieldset>
                )}
                <TombolSimpan batal="/keluarga" />
            </Formulir>
            {dompet.id && <div className="in"><Hapus aksi={hapusDompet.bind(null, dompet.id)} tanya="Hapus dompet ini?" /></div>}
        </Halaman>
    );
}
