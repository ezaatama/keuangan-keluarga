import Link from 'next/link';
import { BarisTarget } from '@/components/Baris';
import { Kepala, Kosong } from '@/components/Bagian';
import { Halaman } from '@/components/Halaman';
import { daftarTarget } from '@/lib/data';
import { terkumpulPerTarget } from '@/lib/hitung';
import { wajibAnggota } from '@/lib/sesi';
import { rupiah } from '@/lib/tampilan';

export default async function Tabungan() {
    const anggota = await wajibAnggota();
    const bukanAnak = anggota.peran !== 'anak';
    const [target, terkumpul] = await Promise.all([daftarTarget(anggota), terkumpulPerTarget(anggota.keluarga_id)]);
    const total = Object.values(terkumpul).reduce((a, b) => a + b, 0);

    return (
        <Halaman judul="Tabungan" menu="tabungan">
            <Kepala ikon="tabungan" judul="Target tabungan" ket={`Terkumpul ${rupiah(total)} di ${target.length} target.`}>
                {bukanAnak && <Link className="btn" href="/tabungan/create">Tambah target</Link>}
            </Kepala>
            <div className="in sec">
                <h2 className="sr">Daftar target</h2>
                {target.map((t) => <BarisTarget key={t.id} t={t} terkumpul={terkumpul[t.id] ?? 0} bisaDiubah={bukanAnak} />)}
                {target.length === 0 && <Kosong>Belum ada target. Contoh: dana darurat atau liburan.</Kosong>}
            </div>
        </Halaman>
    );
}
