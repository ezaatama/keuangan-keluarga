import Link from 'next/link';
import { aktifkanKategori } from '@/aksi/anggaran';
import { BarisAnggaran } from '@/components/Baris';
import { Kepala } from '@/components/Bagian';
import { Formulir, Tombol } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { q } from '@/lib/db';
import { batasPerKategori, terpakaiPerKategori } from '@/lib/hitung';
import { wajibAnggota } from '@/lib/sesi';
import { rupiah } from '@/lib/tampilan';
import { bulanIni, hariIni, teksBulan } from '@/lib/tanggal';

export default async function Anggaran() {
    const anggota = await wajibAnggota('admin', 'anggota');
    const admin = anggota.peran === 'admin';
    const [semua, terpakai, batas] = await Promise.all([
        q('SELECT * FROM kategori WHERE keluarga_id = ? ORDER BY id', [anggota.keluarga_id]),
        terpakaiPerKategori(anggota.keluarga_id, bulanIni()),
        batasPerKategori(anggota.keluarga_id, bulanIni()),
    ]);
    const aktif = semua.filter((k) => !k.diarsipkan);
    const arsip = semua.filter((k) => k.diarsipkan);
    // Yang punya batas ditaruh di atas.
    const pengeluaran = aktif.filter((k) => k.jenis === 'keluar').sort((a, b) => (batas[b.id] > 0) - (batas[a.id] > 0));
    const jumlahkan = (peta) => pengeluaran.filter((k) => batas[k.id] > 0).reduce((total, k) => total + (peta[k.id] ?? 0), 0);

    return (
        <Halaman judul="Anggaran" menu="anggaran">
            <Kepala ikon="anggaran" judul={`Anggaran ${teksBulan(hariIni())}`} ket={`Terpakai ${rupiah(jumlahkan(terpakai))} dari ${rupiah(jumlahkan(batas))}.`}>
                {admin && <Link className="btn" href="/kategori/create">Tambah kategori</Link>}
            </Kepala>
            <div className="in sec">
                <h2 className="sr">Kategori pengeluaran</h2>
                <div className="two rapat">
                    {pengeluaran.map((k) => <BarisAnggaran key={k.id} kategori={k} terpakai={terpakai[k.id]} batas={batas[k.id]} bisaDiubah={admin} />)}
                </div>
                {admin && (
                    <div className="two jarak">
                        <section>
                            <h2>Kategori pemasukan</h2>
                            {aktif.filter((k) => k.jenis === 'masuk').map((k) => (
                                <div key={k.id} className="li row sp"><h3>{k.nama}</h3><Link className="txt" href={`/kategori/${k.id}/edit`}>Ubah</Link></div>
                            ))}
                        </section>
                        {arsip.length > 0 && (
                            <section>
                                <h2>Diarsipkan</h2>
                                {arsip.map((k) => (
                                    <div key={k.id} className="li row sp"><h3>{k.nama}</h3><Formulir aksi={aktifkanKategori.bind(null, k.id)}><Tombol kelas="txt">Aktifkan lagi</Tombol></Formulir></div>
                                ))}
                            </section>
                        )}
                    </div>
                )}
            </div>
        </Halaman>
    );
}
