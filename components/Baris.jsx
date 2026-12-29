// Satu baris daftar untuk transaksi, tagihan, target, dan anggaran. Dipakai di dasbor dan di halamannya masing-masing.
import Link from 'next/link';
import { hapusTransaksi, pulihkanTransaksi } from '@/aksi/transaksi';
import { teksSisaCicilan } from '@/lib/cicilan';
import { ikonUntuk, rupiah } from '@/lib/tampilan';
import { hariIni, selisihHari, teksBulan, teksPendek } from '@/lib/tanggal';
import { Avatar, SisaWaktu } from './Bagian';
import { Formulir, Tombol } from './Formulir';
import { Ikon } from './Ikon';

/** t: dari daftarTransaksi(). aksi: 'ubah' atau 'pulihkan' untuk menampilkan tombol. */
export function BarisTransaksi({ t, anggota, aksi }) {
    const [ikon, warna] = { transfer: ['transfer', 0], setor: ['tabungan', 2] }[t.jenis] ?? ikonUntuk(t.kategori);
    const keterangan = {
        transfer: `Transfer, ${t.dompet} ke ${t.dompet_tujuan}`,
        setor: `Setoran tabungan, dari ${t.dompet}`,
    }[t.jenis] ?? `${t.kategori}, ${t.dompet}`;
    const bolehDiubah = anggota.peran === 'admin' || t.dicatat_oleh === anggota.id;

    return (
        <div className={`li tr ${aksi ? 'aksi' : ''}`}>
            <div className="ikon-orang"><Ikon nama={ikon} warna={warna} /><Avatar id={t.dicatat_oleh} nama={t.pencatat} /></div>
            <div>
                <h3>{t.catatan || t.kategori || 'Tanpa catatan'}</h3>
                <span className="soft">{teksPendek(t.tanggal)}, {keterangan}, oleh {t.pencatat}</span>
            </div>
            <b className={`num ${t.jenis === 'masuk' ? 'naik' : ''}`}>{{ masuk: '+', keluar: '−' }[t.jenis]}{rupiah(t.jumlah)}</b>
            {aksi && (
                <div className="ac">
                    {bolehDiubah && aksi === 'ubah' && (
                        <>
                            <Link className="txt" href={`/transaksi/${t.id}/edit`}>Ubah</Link>
                            {/* Tanpa konfirmasi karena bisa langsung diurungkan. */}
                            <Formulir aksi={hapusTransaksi.bind(null, t.id)}><Tombol kelas="txt">Hapus</Tombol></Formulir>
                        </>
                    )}
                    {bolehDiubah && aksi === 'pulihkan' && <Formulir aksi={pulihkanTransaksi.bind(null, t.id)}><Tombol kelas="txt">Pulihkan</Tombol></Formulir>}
                </div>
            )}
        </div>
    );
}

export function BarisTagihan({ t, bisaDiubah = false }) {
    const [ikon, warna] = ikonUntuk(t.nama);
    const sisa = teksSisaCicilan(t);

    return (
        <div className="li baris-ikon">
            <Ikon nama={ikon} warna={warna} />
            <div className="row sp">
                <div>
                    <h3>{t.nama}</h3>
                    <SisaWaktu tanggal={t.jatuh_tempo} />
                    {sisa && <div className="soft">Sisa cicilan {sisa}</div>}
                </div>
                <div className="row baris-aksi">
                    <b className="num">{rupiah(t.jumlah)}</b>
                    <Link className="alt" href={`/tagihan/${t.id}/bayar`}>Bayar</Link>
                    {bisaDiubah && <Link className="txt" href={`/tagihan/${t.id}/edit`}>Ubah</Link>}
                </div>
            </div>
        </div>
    );
}

export function BarisUtang({ u, bisaDiubah }) {
    const lunas = u.sisa <= 0;
    const sisa = teksSisaCicilan(u);

    return (
        <div className="li baris-ikon">
            <Ikon nama="cicilan" warna={u.jenis === 'utang' ? 1 : 2} />
            <div>
                <div className="row sp">
                    <h3>{u.pihak}</h3>
                    <b className="num">{lunas ? 'Lunas' : `Sisa ${rupiah(u.sisa)}`}</b>
                </div>
                <div className="bar"><i style={{ width: `${Math.min(100, (1 - u.sisa / u.pokok) * 100)}%` }} /></div>
                <div className="row sp">
                    <div>
                        <div className="soft">Pokok {rupiah(u.pokok)}{!lunas && sisa && `, sisa cicilan ${sisa}`}</div>
                        {!lunas && <SisaWaktu tanggal={u.jatuh_tempo} />}
                    </div>
                    <span>
                        {!lunas && <Link className="alt" href={`/utang/${u.id}/bayar`}>{u.jenis === 'utang' ? 'Bayar cicilan' : 'Terima pelunasan'}</Link>}
                        {bisaDiubah && <Link className="txt" href={`/utang/${u.id}/edit`}>Ubah</Link>}
                    </span>
                </div>
            </div>
        </div>
    );
}

export function BarisTarget({ t, terkumpul, bisaDiubah }) {
    const [ikon, warna] = ikonUntuk(t.nama);
    const persen = Math.min(100, (terkumpul / t.nilai_target) * 100);
    const tercapai = terkumpul >= t.nilai_target;
    // Perkiraan setoran per bulan supaya target tercapai, dibulatkan ke atas per Rp1.000.
    const sisaBulan = Math.max(1, Math.ceil(selisihHari(hariIni(), t.tenggat) / 30));
    const perBulan = Math.ceil((t.nilai_target - terkumpul) / sisaBulan / 1000) * 1000;

    return (
        <div className="li baris-ikon">
            <Ikon nama={ikon} warna={warna} />
            <div>
                <div className="row sp">
                    <h3>{t.nama}</h3>
                    <span className="num">{rupiah(terkumpul)} <span className="soft">dari {rupiah(t.nilai_target)}</span></span>
                </div>
                <div className="bar h"><i style={{ width: `${persen}%` }} /></div>
                <div className="row sp">
                    <span className="soft">{tercapai ? 'Target tercapai' : `${Math.floor(persen)}%, perlu ${rupiah(perBulan)} per bulan sampai ${teksBulan(t.tenggat)}`}</span>
                    <span>
                        {!tercapai && <Link className="alt" href={`/tabungan/${t.id}/setor`}>Setor</Link>}
                        {bisaDiubah && <Link className="txt" href={`/tabungan/${t.id}/edit`}>Ubah</Link>}
                    </span>
                </div>
            </div>
        </div>
    );
}

export function BarisAnggaran({ kategori, terpakai = 0, batas = 0, bisaDiubah = false }) {
    const [ikon, warna] = ikonUntuk(kategori.nama);
    const persen = batas ? (terpakai / batas) * 100 : 0;
    const [kelas, teks] = !batas ? ['soft', 'Belum ada batas']
        : persen > 100 ? ['ov', `Lewat ${rupiah(terpakai - batas)}`]
        : persen === 100 ? ['ov', 'Batas sudah habis']
        : persen >= 80 ? ['wn', `Hampir habis, sisa ${rupiah(batas - terpakai)}`]
        : ['soft', `Sisa ${rupiah(batas - terpakai)}`];

    return (
        <div className="li baris-ikon">
            <Ikon nama={ikon} warna={warna} />
            <div>
                <div className="row sp">
                    <h3>{kategori.nama}</h3>
                    <span className="num">{rupiah(terpakai)} {batas > 0 && <span className="soft">dari {rupiah(batas)}</span>}</span>
                </div>
                {batas > 0 && <div className={`bar ${persen >= 100 ? 'o' : persen >= 80 ? 'w' : ''}`}><i style={{ width: `${Math.min(persen, 100)}%` }} /></div>}
                <div className="row sp">
                    <span className={kelas}>{teks}</span>
                    {bisaDiubah && <Link className="txt" href={`/kategori/${kategori.id}/edit`}>Atur batas</Link>}
                </div>
            </div>
        </div>
    );
}
