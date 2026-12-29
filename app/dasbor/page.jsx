import Link from 'next/link';
import { BarisAnggaran, BarisTagihan, BarisTransaksi } from '@/components/Baris';
import { Kosong } from '@/components/Bagian';
import { Grafik } from '@/components/Grafik';
import { Halaman } from '@/components/Halaman';
import { Ikon } from '@/components/Ikon';
import { daftarTarget, daftarTransaksi, dompetTersedia, kategoriAktif, tagihanBelumLunas, transaksiTerlihat } from '@/lib/data';
import { q, sekarang } from '@/lib/db';
import { batasPerKategori, saldoHarian, terkumpulPerTarget, terpakaiPerKategori } from '@/lib/hitung';
import { HARI_PENGINGAT } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';
import { ikonUntuk, rupiah } from '@/lib/tampilan';
import { bulanIni, hariIni, rentangBulan, selisihHari, teksBulan } from '@/lib/tanggal';

export default async function Dasbor() {
    const anggota = await wajibAnggota();
    const anak = anggota.peran === 'anak';
    const keluarga = anggota.keluarga_id;

    const [dompet, terpakai, batas, kategori, tagihan, target, terkumpul, transaksi, arusKas] = await Promise.all([
        dompetTersedia(anggota),
        terpakaiPerKategori(keluarga, bulanIni()),
        batasPerKategori(keluarga, bulanIni()),
        kategoriAktif(anggota),
        tagihanBelumLunas(anggota),
        daftarTarget(anggota),
        terkumpulPerTarget(keluarga),
        daftarTransaksi(anggota, { batas: 5 }),
        arusKasBulanIni(anggota),
    ]);
    const saldo = Object.fromEntries(dompet.map((d) => [d.id, d.saldo]));
    const grafik = await saldoHarian(keluarga, dompet.map((d) => d.id), saldo);

    const mendesak = tagihan.filter((t) => selisihHari(hariIni(), t.jatuh_tempo) <= HARI_PENGINGAT).length;
    // Kategori yang punya batas, diurutkan dari yang paling terpakai.
    const persen = (k) => ((terpakai[k.id] ?? 0) / batas[k.id]) * 100;
    const berbatas = kategori.filter((k) => k.jenis === 'keluar' && batas[k.id] > 0).sort((a, b) => persen(b) - persen(a));
    const menipis = berbatas.filter((k) => persen(k) >= 80).length;

    return (
        <Halaman judul="Dasbor" menu="dasbor">
            <section className="hero">
                <div className="in hero-isi">
                    <div>
                        <h1 className="sapa">{sapaan()}, {anggota.nama}</h1>
                        {!anak && (mendesak > 0 || menipis > 0) && (
                            <p className="perhatian">
                                {mendesak > 0 && <a href="#tagihan"><Ikon nama="peringatan" />{mendesak} tagihan perlu segera dibayar</a>}
                                {menipis > 0 && <a href="#anggaran"><Ikon nama="peringatan" />{menipis} anggaran hampir atau sudah habis</a>}
                            </p>
                        )}
                        <p className="saldo-label">{anak ? 'Saldo uang sakumu' : 'Saldo semua dompet'}</p>
                        <div className="big num">{rupiah(dompet.reduce((total, d) => total + d.saldo, 0))}</div>
                        <div className="aksi-cepat">
                            <Link className="btn" href="/transaksi/create?jenis=keluar"><Ikon nama="keluar" />Catat pengeluaran</Link>
                            <Link className="alt" href="/transaksi/create?jenis=masuk"><Ikon nama="masuk" />Pemasukan</Link>
                            {!anak && <Link className="alt" href="/transaksi/create?jenis=transfer"><Ikon nama="transfer" />Transfer</Link>}
                        </div>
                    </div>
                    {dompet.length > 1 && (
                        <div className="wal">
                            {dompet.map((d, i) => (
                                <div key={d.id}>
                                    <Ikon nama={d.jenis} warna={i % 4} />
                                    <div><span className="soft">{d.nama}</span><b className="num">{rupiah(d.saldo)}</b></div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <Grafik data={grafik} />
            </section>

            <div className="in papan">
                <div className="papan-baris">
                    <UangBulanIni {...arusKas} anak={anak} />
                    {!anak && (
                        <section className="panel hangat" id="tagihan">
                            <KepalaPanel judul="Tagihan terdekat" ke="/tagihan" semua="tagihan" />
                            {tagihan.slice(0, 3).map((t) => <BarisTagihan key={t.id} t={t} />)}
                            {tagihan.length === 0 && <p className="empty">Tidak ada tagihan yang menunggu dibayar.</p>}
                        </section>
                    )}
                </div>

                <section className="panel segar">
                    <KepalaPanel judul="Target tabungan" ke="/tabungan" semua="target" />
                    <div className="celengan-daftar">
                        {target.map((t) => <Celengan key={t.id} t={t} terkumpul={terkumpul[t.id] ?? 0} />)}
                        {target.length === 0 && <Kosong>Belum ada target. Contoh: dana darurat atau liburan.</Kosong>}
                    </div>
                </section>

                <div className="papan-baris">
                    <section className="panel polos">
                        <KepalaPanel judul="Transaksi terakhir" ke="/transaksi" semua="transaksi" />
                        {transaksi.isi.map((t) => <BarisTransaksi key={t.id} t={t} anggota={anggota} />)}
                        {transaksi.total === 0 && <Kosong>Belum ada transaksi. Mulai dengan menekan Catat pengeluaran.</Kosong>}
                    </section>
                    {!anak && (
                        <section className="panel putih" id="anggaran">
                            <KepalaPanel judul="Anggaran" ke="/anggaran" semua="anggaran" />
                            {berbatas.slice(0, 4).map((k) => <BarisAnggaran key={k.id} kategori={k} terpakai={terpakai[k.id]} batas={batas[k.id]} />)}
                            {berbatas.length === 0 && <p className="empty">Belum ada batas anggaran. Atur di menu Anggaran.</p>}
                        </section>
                    )}
                </div>
            </div>
        </Halaman>
    );
}

/** { masuk, keluar, setor } dari transaksi yang boleh dilihat anggota ini. */
async function arusKasBulanIni(anggota) {
    const { syarat, nilai } = transaksiTerlihat(anggota);
    const baris = await q(
        `SELECT t.jenis, SUM(t.jumlah) AS total FROM transaksi t WHERE ${syarat.join(' AND ')} AND t.tanggal BETWEEN ? AND ? GROUP BY t.jenis`,
        [...nilai, ...rentangBulan(bulanIni())],
    );

    return { masuk: 0, keluar: 0, setor: 0, ...Object.fromEntries(baris.map((b) => [b.jenis, b.total])) };
}

function sapaan() {
    const jam = Number(sekarang().slice(11, 13));
    if (jam < 11) return 'Selamat pagi';
    if (jam < 15) return 'Selamat siang';

    return jam < 18 ? 'Selamat sore' : 'Selamat malam';
}

const KepalaPanel = ({ judul, ke, semua }) => (
    <div className="panel-kepala"><h2>{judul}</h2><Link className="txt" href={ke} aria-label={`Lihat semua ${semua}`}>Lihat semua</Link></div>
);

function UangBulanIni({ masuk, keluar, setor, anak }) {
    const sisa = masuk - keluar - setor;
    const lebarPenuh = Math.max(1, masuk, keluar + setor); // 100% batang

    return (
        <section className="panel putih">
            <h2>Uang {teksBulan(hariIni())}</h2>
            {sisa >= 0 ? <p className="arus-inti"><b className="num">{rupiah(sisa)}</b> belum terpakai dari pemasukan <span className="num">{rupiah(masuk)}</span></p>
                // Uang saku anak masuk lewat transfer, jadi tidak dibandingkan dengan pemasukan.
                : anak ? <p className="arus-inti"><b className="num">{rupiah(keluar + setor)}</b> sudah kamu pakai dan tabung</p>
                : <p className="arus-inti"><b className="num ov">{rupiah(-sisa)}</b> lebih besar dari pemasukan <span className="num">{rupiah(masuk)}</span></p>}
            <div className="arus" aria-hidden="true">
                <i style={{ width: `${(keluar / lebarPenuh) * 100}%` }} />
                <i className="tabung" style={{ width: `${(setor / lebarPenuh) * 100}%` }} />
            </div>
            <dl className="rincian">
                <div><dt style={{ '--kotak': 'var(--deep)' }}>Pengeluaran</dt><dd className="num">{rupiah(keluar)}</dd></div>
                <div><dt style={{ '--kotak': 'var(--hijau)' }}>Ditabung</dt><dd className="num">{rupiah(setor)}</dd></div>
            </dl>
        </section>
    );
}

/** Lingkaran yang terisi sesuai persen target. */
function Celengan({ t, terkumpul }) {
    const persen = Math.min(100, Math.floor((terkumpul / t.nilai_target) * 100));
    const y = 100 - persen; // permukaan air di dalam lingkaran 100 x 100

    return (
        <div className="celengan">
            <div className="celengan-gambar">
                <svg viewBox="0 0 100 100" aria-hidden="true"><path d={`M0 ${y}Q25 ${y - 7} 50 ${y}T100 ${y}V100H0Z`} /></svg>
                <b><Ikon nama={ikonUntuk(t.nama)[0]} />{persen}%</b>
            </div>
            <div>
                <h3>{t.nama}</h3>
                <b className="num">{rupiah(terkumpul)}</b> <span className="soft num">dari {rupiah(t.nilai_target)}</span>
                {terkumpul >= t.nilai_target
                    ? <p className="naik"><b>Target tercapai</b></p>
                    : <> <Link className="txt" href={`/tabungan/${t.id}/setor`} aria-label={`Setor ke ${t.nama}`}>Setor</Link></>}
            </div>
        </div>
    );
}
