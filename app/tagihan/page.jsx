import Link from 'next/link';
import { BarisTagihan, BarisUtang } from '@/components/Baris';
import { Kepala, Kosong } from '@/components/Bagian';
import { Halaman } from '@/components/Halaman';
import { daftarUtang, tagihanBelumLunas } from '@/lib/data';
import { wajibAnggota } from '@/lib/sesi';
import { rupiah } from '@/lib/tampilan';

/** Satu halaman untuk tagihan, utang, dan piutang. */
export default async function Tagihan() {
    const anggota = await wajibAnggota('admin', 'anggota');
    const admin = anggota.peran === 'admin';
    const [tagihan, utang] = await Promise.all([tagihanBelumLunas(anggota), daftarUtang(anggota)]);

    return (
        <Halaman judul="Tagihan dan utang" menu="tagihan">
            <Kepala ikon="tagihan" judul="Tagihan dan utang" ket={`Tagihan belum dibayar: ${rupiah(tagihan.reduce((total, t) => total + t.jumlah, 0))}.`}>
                {admin && <><Link className="btn" href="/tagihan/create">Tambah tagihan</Link><Link className="alt" href="/utang/create">Tambah utang</Link></>}
            </Kepala>
            <div className="in sec">
                <h2>Tagihan</h2>
                {tagihan.map((t) => <BarisTagihan key={t.id} t={t} bisaDiubah={admin} />)}
                {tagihan.length === 0 && <Kosong>Tidak ada tagihan yang menunggu dibayar.</Kosong>}

                <div className="two jarak">
                    {[['Utang kita', 'utang'], ['Uang kita di orang lain', 'piutang']].map(([judul, jenis]) => {
                        const daftar = utang.filter((u) => u.jenis === jenis);

                        return (
                            <section key={jenis}>
                                <h2>{judul}</h2>
                                {daftar.map((u) => <BarisUtang key={u.id} u={u} bisaDiubah={admin} />)}
                                {daftar.length === 0 && <p className="empty">Belum ada catatan. {admin ? 'Tekan Tambah utang untuk mencatatnya.' : 'Admin keluarga bisa menambahkannya.'}</p>}
                            </section>
                        );
                    })}
                </div>
            </div>
        </Halaman>
    );
}
