import Link from 'next/link';
import { BarisAnggaran, BarisTagihan, BarisTransaksi } from '@/components/Baris';
import { Kosong } from '@/components/Bagian';
import { Grafik } from '@/components/Grafik';
import { Halaman } from '@/components/Halaman';
import { Ikon } from '@/components/Ikon';
import { arusBulanIni, daftarTarget, daftarTransaksi, dompetTersedia, kategoriAktif, pengeluaranPerKategori, tagihanBelumLunas } from '@/lib/data';
import { sekarang } from '@/lib/db';
import { batasPerKategori, saldoHarian, terkumpulPerTarget, terpakaiPerKategori } from '@/lib/hitung';
import { HARI_PENGINGAT } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';
import { garisHalus, ikonUntuk, rupiah } from '@/lib/tampilan';
import { bulanIni, hariIni, selisihHari, tambahBulan, teksBulan, teksPendek } from '@/lib/tanggal';

export default async function Dasbor() {
    const anggota = await wajibAnggota();
    const anak = anggota.peran === 'anak';
    const keluarga = anggota.keluarga_id;

    const [dompet, terpakai, batas, kategori, tagihan, target, terkumpul, transaksi, arus, pengeluaran] = await Promise.all([
        dompetTersedia(anggota),
        terpakaiPerKategori(keluarga, bulanIni()),
        batasPerKategori(keluarga, bulanIni()),
        kategoriAktif(anggota),
        tagihanBelumLunas(anggota),
        daftarTarget(anggota),
        terkumpulPerTarget(keluarga),
        daftarTransaksi(anggota, { batas: 5 }),
        arusBulanIni(anggota),
        pengeluaranPerKategori(anggota),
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
            <div className="in papan">
                <div className="sapa-baris">
                    <div>
                        <h1>{sapaan()}, {anggota.nama}</h1>
                        <p className="soft">{ringkasan(arus, anak)}</p>
                        {!anak && (mendesak > 0 || menipis > 0) && (
                            <p className="perhatian">
                                {mendesak > 0 && <a href="#tagihan"><Ikon nama="peringatan" />{mendesak} tagihan perlu segera dibayar</a>}
                                {menipis > 0 && <a href="#anggaran"><Ikon nama="peringatan" />{menipis} anggaran hampir atau sudah habis</a>}
                            </p>
                        )}
                    </div>
                    <div className="aksi-cepat">
                        <Link className="btn" href="/transaksi/create?jenis=keluar"><Ikon nama="keluar" />Catat pengeluaran</Link>
                        <Link className="alt" href="/transaksi/create?jenis=masuk"><Ikon nama="masuk" />Pemasukan</Link>
                        {!anak && dompet.length > 1 && <Link className="alt" href="/transaksi/create?jenis=transfer"><Ikon nama="transfer" />Transfer</Link>}
                    </div>
                </div>

                <section className="angka" aria-label="Ringkasan bulan ini">
                    <Angka judul={anak ? 'Saldo uang sakumu' : 'Saldo semua dompet'} ikon="tunai" nilai={grafik.at(-1).saldo} deret={grafik.slice(-30).map((h) => h.saldo)} kelas="pokok">30 hari terakhir</Angka>
                    <Angka judul="Pemasukan" ikon="masuk" warna={2} nilai={arus.masuk.total} deret={arus.masuk.harian} garis="var(--hijau)"><Banding {...arus.masuk} naikBagus /></Angka>
                    <Angka judul="Pengeluaran" ikon="keluar" warna={0} nilai={arus.keluar.total} deret={arus.keluar.harian} garis="var(--utama)"><Banding {...arus.keluar} /></Angka>
                    <Angka judul="Ditabung" ikon="tabungan" warna={1} nilai={arus.setor.total} deret={arus.setor.harian} garis="var(--grafik-2)"><Banding {...arus.setor} naikBagus /></Angka>
                </section>

                <div className="papan-tren">
                    <section className="panel">
                        <Grafik data={grafik} />
                        {dompet.length > 1 && (
                            <div className="wal">
                                {dompet.map((d) => <div key={d.id}><Ikon nama={d.jenis} /><div><span className="soft">{d.nama}</span><b className="num">{rupiah(d.saldo)}</b></div></div>)}
                            </div>
                        )}
                    </section>
                    <PanelKategori pengeluaran={pengeluaran} />
                </div>

                <div className="papan-isi">
                    <section className="panel">
                        <KepalaPanel judul="Transaksi terakhir" ke="/transaksi" semua="transaksi" />
                        {transaksi.isi.map((t) => <BarisTransaksi key={t.id} t={t} anggota={anggota} />)}
                        {transaksi.total === 0 && <Kosong>Belum ada transaksi. Mulai dengan menekan Catat pengeluaran.</Kosong>}
                    </section>
                    {!anak && (
                        <section className="panel" id="anggaran">
                            <KepalaPanel judul="Anggaran" ke="/anggaran" semua="anggaran" />
                            {berbatas.length > 0 && <Meter berbatas={berbatas} terpakai={terpakai} batas={batas} persen={persen} />}
                            {berbatas.slice(0, 2).map((k) => <BarisAnggaran key={k.id} kategori={k} terpakai={terpakai[k.id]} batas={batas[k.id]} />)}
                            {berbatas.length === 0 && <p className="empty">Belum ada batas anggaran. Atur di menu Anggaran.</p>}
                        </section>
                    )}
                    {!anak && (
                        <section className="panel" id="tagihan">
                            <KepalaPanel judul="Tagihan terdekat" ke="/tagihan" semua="tagihan" />
                            {tagihan.slice(0, 4).map((t) => <BarisTagihan key={t.id} t={t} />)}
                            {tagihan.length === 0 && <p className="empty">Tidak ada tagihan yang menunggu dibayar.</p>}
                        </section>
                    )}
                    <section className="panel">
                        <KepalaPanel judul="Target tabungan" ke="/tabungan" semua="target" />
                        <div className="celengan-daftar">
                            {target.map((t) => <Celengan key={t.id} t={t} terkumpul={terkumpul[t.id] ?? 0} />)}
                            {target.length === 0 && <p className="empty">Belum ada target. Contoh: dana darurat atau liburan.</p>}
                        </div>
                    </section>
                </div>
            </div>
        </Halaman>
    );
}

function sapaan() {
    const jam = Number(sekarang().slice(11, 13));
    if (jam < 11) return 'Selamat pagi';
    if (jam < 15) return 'Selamat siang';

    return jam < 18 ? 'Selamat sore' : 'Selamat malam';
}

function ringkasan({ masuk, keluar, setor }, anak) {
    const dipakai = keluar.total + setor.total;
    const sisa = masuk.total - dipakai;
    // Uang saku anak masuk lewat transfer, jadi tidak dibandingkan dengan pemasukan.
    if (anak) return `${rupiah(dipakai)} sudah kamu pakai dan tabung di ${teksBulan(hariIni())}.`;
    if (masuk.total === 0 && dipakai === 0) return `Belum ada catatan di ${teksBulan(hariIni())}.`;
    if (sisa < 0) return `Pengeluaran dan tabungan ${teksBulan(hariIni())} lebih besar ${rupiah(-sisa)} dari pemasukan.`;

    return `${rupiah(sisa)} belum terpakai dari pemasukan ${teksBulan(hariIni())}.`;
}

const KepalaPanel = ({ judul, ke, semua }) => (
    <div className="panel-kepala"><h2>{judul}</h2><Link className="txt" href={ke} aria-label={`Lihat semua ${semua}`}>Lihat semua</Link></div>
);

/** Kartu angka dengan grafik kecil. deret: nilai per hari. children = keterangan di bawah angka. */
function Angka({ judul, ikon, warna = 0, nilai, deret, garis, kelas = '', children }) {
    const maks = Math.max(1, ...deret);
    const min = Math.min(0, ...deret);
    const titik = deret.map((n, i) => [(i / (deret.length - 1)) * 76, 36 - ((n - min) / (maks - min)) * 36]);

    return (
        <div className={`stat ${kelas}`}>
            <h2 className="stat-judul"><Ikon nama={ikon} warna={warna} />{judul}</h2>
            <div><b className="num">{rupiah(nilai)}</b><span className="soft">{children}</span></div>
            {titik.length > 1 && <svg className="percik" viewBox="0 0 76 36" preserveAspectRatio="none" style={{ color: garis }} aria-hidden="true"><path d={garisHalus(titik)} vectorEffect="non-scaling-stroke" /></svg>}
        </div>
    );
}

/** Contoh: "Naik 8% dari 1-29 Nov". naikBagus: hijau jika naik, selain itu hijau jika turun. */
function Banding({ total, lalu, naikBagus = false }) {
    if (lalu === 0) return 'Bulan lalu belum ada catatan';
    const persen = Math.round(((total - lalu) / lalu) * 100);
    const periode = `1-${teksPendek(tambahBulan(hariIni(), -1))}`;
    if (persen === 0) return `Sama dengan ${periode}`;

    return <><span className={persen > 0 === naikBagus ? 'naik' : 'wn'}>{persen > 0 ? 'Naik' : 'Turun'} {Math.abs(persen)}%</span> dari {periode}</>;
}

/** Donat pengeluaran bulan ini: empat kategori terbesar, sisanya digabung. */
function PanelKategori({ pengeluaran }) {
    const total = pengeluaran.reduce((jumlah, k) => jumlah + k.total, 0);
    const lain = pengeluaran.slice(4);
    const bagian = lain.length > 1 ? [...pengeluaran.slice(0, 4), { nama: `${lain.length} kategori lain`, total: lain.reduce((jumlah, k) => jumlah + k.total, 0) }] : pengeluaran;
    const persen = (n) => (n / total) * 100;
    const mulai = (i) => bagian.slice(0, i).reduce((jumlah, k) => jumlah + persen(k.total), 0);

    return (
        <section className="panel">
            <div className="panel-kepala"><h2>Pengeluaran per kategori</h2></div>
            {total === 0 ? <p className="empty">Belum ada pengeluaran bulan ini. Setelah dicatat, pembagiannya tampil di sini.</p> : (
                <>
                    <div className="donat-baris">
                        <div className="donat">
                            <svg viewBox="0 0 42 42" aria-hidden="true">
                                {bagian.map((k, i) => <circle key={k.nama} cx="21" cy="21" r="17" pathLength="100" stroke={`var(--grafik-${i + 1})`} strokeDasharray={`${Math.max(0.5, persen(k.total) - (bagian.length > 1 ? 0.8 : 0))} 100`} strokeDashoffset={-mulai(i)} />)}
                            </svg>
                            <div><b className="num">{rupiah(total)}</b>{teksBulan(hariIni())}</div>
                        </div>
                        <ul className="donat-daftar">
                            {bagian.map((k, i) => <li key={k.nama}><i style={{ background: `var(--grafik-${i + 1})` }} /><span>{k.nama}<span className="soft num">{rupiah(k.total)}</span></span><b className="num">{Math.round(persen(k.total))}%</b></li>)}
                        </ul>
                    </div>
                    <div className="sorot"><Ikon nama={ikonUntuk(pengeluaran[0].nama)[0]} /><p>Paling banyak untuk <b>{pengeluaran[0].nama}</b>.</p></div>
                </>
            )}
        </section>
    );
}

/** Setengah lingkaran: berapa bagian dari semua batas yang sudah terpakai, lalu jumlah kategori per keadaan. */
function Meter({ berbatas, terpakai, batas, persen }) {
    const jumlah = (peta) => berbatas.reduce((total, k) => total + (peta[k.id] ?? 0), 0);
    const semua = Math.floor((jumlah(terpakai) / jumlah(batas)) * 100);
    const warna = semua >= 100 ? 'var(--bahaya)' : semua >= 80 ? 'var(--peringatan)' : 'var(--hijau)';
    const habis = berbatas.filter((k) => persen(k) >= 100).length;
    const hampir = berbatas.filter((k) => persen(k) >= 80).length - habis;

    return (
        <>
            <div className="meter">
                <svg viewBox="0 0 120 66" aria-hidden="true">
                    <path d="M10 60A50 50 0 0 1 110 60" stroke="var(--jalur)" />
                    <path d="M10 60A50 50 0 0 1 110 60" pathLength="100" stroke={warna} strokeDasharray={`${Math.min(100, semua)} 100`} />
                </svg>
                <div><b>{semua}%</b>terpakai</div>
            </div>
            <dl className="keadaan">
                <div><dt className="naik">Aman</dt><dd>{berbatas.length - hampir - habis}</dd></div>
                <div><dt className="wn">Hampir habis</dt><dd>{hampir}</dd></div>
                <div><dt className="ov">Habis</dt><dd>{habis}</dd></div>
            </dl>
        </>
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
