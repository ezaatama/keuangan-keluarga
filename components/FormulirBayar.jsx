import { dompetTersedia } from '@/lib/data';
import { rupiah } from '@/lib/tampilan';
import { hariIni } from '@/lib/tanggal';
import { Kepala } from './Bagian';
import { Formulir, Isian, Pilihan, TombolSimpan } from './Formulir';
import { Halaman } from './Halaman';

/** [[id, 'Tunai (Rp50.000)'], ...] untuk <Pilihan>. */
export const pilihanDompet = (dompet) => dompet.map((d) => [d.id, `${d.nama} (${rupiah(d.saldo)})`]);

export const TanpaDompet = () => <p className="in sec">Belum ada dompet yang bisa kamu pakai. Minta admin keluarga membagikan satu dompet untukmu.</p>;

/** Dipakai bersama untuk bayar tagihan, cicilan utang, dan setoran tabungan. */
export async function FormulirBayar({ anggota, judul, menu, aksi, jumlah = '', labelDompet = 'Dari dompet', periode, ikon = 'keluar' }) {
    const dompet = await dompetTersedia(anggota);

    return (
        <Halaman judul={judul} menu={menu}>
            <Kepala ikon={ikon} judul={judul} ket="Hanya mencatat. Tidak ada uang yang dipindahkan dari rekeningmu." />
            {dompet.length === 0 ? <TanpaDompet /> : (
                <Formulir className="in sec sempit" aksi={aksi}>
                    {periode && <input type="hidden" name="periode_tagihan" value={periode} />}
                    <Isian nama="jumlah" label="Jumlah (Rp)" tipe="uang" nilai={jumlah} required autoFocus />
                    <Pilihan nama="dompet_id" label={labelDompet} pilihan={pilihanDompet(dompet)} />
                    <Isian nama="tanggal" label="Tanggal" tipe="date" nilai={hariIni()} max={hariIni()} required />
                    <TombolSimpan batal={`/${menu}`} />
                </Formulir>
            )}
        </Halaman>
    );
}
