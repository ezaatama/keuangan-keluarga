import Form from 'next/form';
import Link from 'next/link';
import { BarisTransaksi } from '@/components/Baris';
import { Kepala, Kosong, PindahHalaman } from '@/components/Bagian';
import { PilihLangsung } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { daftarTransaksi, nomorHalaman, PER_HALAMAN, transaksiTerlihat } from '@/lib/data';
import { satu } from '@/lib/db';
import { JENIS_TRANSAKSI } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';
import { bulanIni, tambahBulan, teksBulan } from '@/lib/tanggal';

export default async function Transaksi({ searchParams }) {
    const anggota = await wajibAnggota();
    const { cari = '', bulan = '', jenis = '', halaman: nomor } = await searchParams;
    const halaman = nomorHalaman(nomor);
    const [{ isi, total }, pilihanBulan] = await Promise.all([
        daftarTransaksi(anggota, { saringan: { cari, bulan, jenis }, halaman, batas: PER_HALAMAN }),
        bulanYangAda(anggota),
    ]);
    const saringan = new URLSearchParams({ cari, bulan, jenis });

    return (
        <Halaman judul="Transaksi" menu="transaksi">
            <Kepala ikon="transaksi" judul="Transaksi" ket={anggota.peran === 'anak' ? 'Catatan milikmu sendiri.' : 'Semua catatan dari seluruh anggota.'}>
                <Link className="btn" href="/transaksi/create">Catat transaksi</Link>
            </Kepala>
            <div className="in sec">
                <Form className="flt" action="/transaksi">
                    <label className="isian"><span>Cari</span><input className="f" type="search" name="cari" maxLength={100} placeholder="Catatan atau kategori" defaultValue={cari} /></label>
                    <label className="isian">
                        <span>Bulan</span>
                        <PilihLangsung className="f" name="bulan" defaultValue={bulan}>
                            <option value="">Semua bulan</option>
                            {pilihanBulan.map((b) => <option key={b} value={b}>{teksBulan(`${b}-01`)}</option>)}
                        </PilihLangsung>
                    </label>
                    <label className="isian">
                        <span>Jenis</span>
                        <PilihLangsung className="f" name="jenis" defaultValue={jenis}>
                            <option value="">Semua jenis</option>
                            {Object.entries(JENIS_TRANSAKSI).map(([kunci, teks]) => <option key={kunci} value={kunci}>{teks}</option>)}
                        </PilihLangsung>
                    </label>
                    <button className="alt">Cari</button>
                </Form>

                <div className="row sp atas-14">
                    <span className="soft">{total} transaksi</span>
                    <div>
                        <a className="txt" href={`/transaksi/csv?${saringan}`}>Unduh CSV</a>{' '}
                        <Link className="txt" href="/transaksi/sampah">Baru dihapus</Link>
                    </div>
                </div>

                <h2 className="sr">Daftar transaksi</h2>
                {isi.map((t) => <BarisTransaksi key={t.id} t={t} anggota={anggota} aksi="ubah" />)}
                {isi.length === 0 && (
                    <Kosong>{cari || bulan || jenis || total > 0 ? 'Tidak ada yang cocok. Ubah saringan atau catat transaksi baru.' : 'Belum ada transaksi. Mulai dengan menekan Catat transaksi.'}</Kosong>
                )}
                <PindahHalaman halaman={halaman} total={total} perHalaman={PER_HALAMAN} alamat={(n) => `/transaksi?${saringan}&halaman=${n}`} />
            </div>
        </Halaman>
    );
}

/** Dari bulan ini mundur sampai transaksi tertua: ['2026-12', '2026-11', ...] */
async function bulanYangAda(anggota) {
    const { syarat, nilai } = transaksiTerlihat(anggota);
    const { tertua } = await satu(`SELECT MIN(t.tanggal) AS tertua FROM transaksi t WHERE ${syarat.join(' AND ')}`, nilai);
    const hasil = [];
    for (let b = bulanIni(); b >= (tertua ?? bulanIni()).slice(0, 7); b = tambahBulan(`${b}-01`, -1).slice(0, 7)) hasil.push(b);

    return hasil;
}
