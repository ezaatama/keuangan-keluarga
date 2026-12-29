import { cookies } from 'next/headers';
import Form from 'next/form';
import Link from 'next/link';
import { pilihKeluarga } from '@/aksi/keluarga';
import { keluar } from '@/aksi/akun';
import { satu } from '@/lib/db';
import { bacaAnggota, bacaPengguna } from '@/lib/sesi';
import { Avatar } from './Bagian';
import { Formulir, PilihLangsung, Tombol } from './Formulir';
import { Ikon } from './Ikon';
import { Pesan } from './Pesan';
import { TandaMemuat } from './TandaMemuat';

export const NAMA_APLIKASI = 'Keuangan Keluarga';

// [menu, ikon, label, lanjutan label di laptop, tampil untuk anak]
const MENU = [
    ['dasbor', 'rumah', 'Dasbor', '', true],
    ['transaksi', 'transaksi', 'Transaksi', '', true],
    ['anggaran', 'anggaran', 'Anggaran', '', false],
    ['tabungan', 'tabungan', 'Tabungan', '', true],
    ['tagihan', 'tagihan', 'Tagihan', ' dan utang', false],
    ['keluarga', 'keluarga', 'Keluarga', '', true],
];

/** Kerangka semua halaman. menu: menu yang aktif. Daftar menu hanya muncul jika pengguna sudah punya keluarga. */
export async function Halaman({ judul, menu, children }) {
    const pengguna = await bacaPengguna();
    const anggota = await bacaAnggota();
    const bukanAnak = anggota && anggota.peran !== 'anak';
    const { belumDibaca } = bukanAnak ? await satu('SELECT COUNT(*) AS belumDibaca FROM notifikasi WHERE anggota_id = ? AND dibaca_pada IS NULL', [anggota.id]) : { belumDibaca: 0 };

    return (
        <>
            <title>{`${judul} · ${NAMA_APLIKASI}`}</title>
            <div className="kerangka">
                <div className="sisi">
                    {anggota?.semua.length > 1 ? (
                        <Formulir aksi={pilihKeluarga}>
                            <PilihLangsung className="f pilih-keluarga" name="keluarga_id" aria-label="Pilih keluarga" defaultValue={anggota.keluarga_id} key={anggota.keluarga_id}>
                                {anggota.semua.map((k) => <option key={k.id} value={k.keluarga_id}>{k.nama_keluarga}</option>)}
                            </PilihLangsung>
                        </Formulir>
                    ) : <Merek nama={anggota?.nama_keluarga} />}

                    {anggota && (
                        <nav className="menu" aria-label="Halaman">
                            {MENU.filter(([, , , , untukAnak]) => untukAnak || bukanAnak).map(([nama, ikon, label, lanjutan]) => (
                                <Link key={nama} href={`/${nama}`} aria-current={menu === nama ? 'page' : undefined}>
                                    <Ikon nama={ikon} /><span>{label}<span className="lebar">{lanjutan}</span></span><TandaMemuat />
                                </Link>
                            ))}
                        </nav>
                    )}
                    {anggota?.peran === 'admin' && (
                        <div className="ajakan">
                            <img src="/img/rumah.svg" alt="" width="240" height="130" />
                            <p>Satu buku keuangan untuk seluruh keluarga.</p>
                            <Link className="alt" href="/keluarga/undang">Undang anggota</Link>
                        </div>
                    )}
                </div>

                <header className="atas">
                    {anggota && menu !== 'transaksi' && (
                        <Form className="cari-atas" action="/transaksi" role="search">
                            <input className="f" type="search" name="cari" maxLength={100} placeholder="Cari transaksi" aria-label="Cari transaksi" />
                            <button className="alt">Cari</button>
                        </Form>
                    )}
                    {pengguna && (
                        <div className="akun-menu">
                            {bukanAnak && (
                                <Link className="lonceng" href="/notifikasi" aria-label={`Notifikasi${belumDibaca ? `, ${belumDibaca} belum dibaca` : ''}`} aria-current={menu === 'notifikasi' ? 'page' : undefined}>
                                    <Ikon nama="notifikasi" />
                                    {belumDibaca > 0 && <b>{belumDibaca > 9 ? '9+' : belumDibaca}</b>}
                                </Link>
                            )}
                            <Link className="txt akun-tautan" href="/akun">
                                {anggota && <Avatar id={anggota.id} nama={anggota.nama} />}
                                <span>{pengguna.nama}</span>
                            </Link>
                            <Formulir aksi={keluar}><Tombol kelas="txt">Keluar</Tombol></Formulir>
                        </div>
                    )}
                </header>

                <main>
                    <div className="in"><TempatPesan /></div>
                    {children}
                </main>

                <footer>
                    <div className="in soft">Website ini hanya mencatat, tidak memindahkan uang. <Link href="/privasi">Kebijakan privasi</Link></div>
                </footer>
            </div>
        </>
    );
}

/** Logo dan nama keluarga. Sebelum punya keluarga, nama aplikasinya. */
const Merek = ({ nama, ke = '/' }) => (
    <Link className="brand" href={ke}><img src="/img/favicon.svg" alt="" width="36" height="36" /><span>{nama ?? NAMA_APLIKASI}{nama && <small>{NAMA_APLIKASI}</small>}</span></Link>
);

/** Kerangka halaman masuk, daftar, dan kata sandi: grafik di satu sisi, formulir di sisi lain. */
export function HalamanAuth({ judul, ket, children }) {
    return (
        <main>
            <title>{`${judul} · ${NAMA_APLIKASI}`}</title>
            <div className="auth">
                <aside className="auth-sisi">
                    <Merek ke="/masuk" />
                    <p className="auth-slogan">Satu buku keuangan untuk seluruh keluarga.</p>
                    <figure className="auth-grafik">
                        <div className="auth-bidang" aria-hidden="true">
                            {/* Posisi label mengikuti titik belok garis ini. */}
                            <img src="/img/rumah.svg" alt="" width="240" height="130" />
                            <svg viewBox="0 0 600 300" preserveAspectRatio="none">
                                <path className="grafik-isi" d="M0 220H72V80H222V135H372V175H510V215H600V300H0Z" />
                                <path className="grafik-garis" d="M0 220H72V80H222V135H372V175H510V215H600" />
                            </svg>
                            <span className="auth-label" style={{ left: '12%', top: '26.7%' }}>Gaji<b className="num">+Rp8.500.000</b></span>
                            <span className="auth-label" style={{ left: '37%', top: '45%' }}>Belanja dapur<b className="num">−Rp780.000</b></span>
                            <span className="auth-label" style={{ left: '62%', top: '58.3%' }}>Dana darurat<b className="num">Rp1.000.000</b></span>
                        </div>
                        <figcaption>Contoh catatan satu bulan</figcaption>
                    </figure>
                </aside>
                <div className="auth-isi">
                    <h1>{judul}</h1>
                    {ket && <p className="auth-ket">{ket}</p>}
                    <TempatPesan />
                    {children}
                    <p className="soft auth-kaki">Website ini hanya mencatat, tidak memindahkan uang. <Link href="/privasi">Kebijakan privasi</Link></p>
                </div>
            </div>
        </main>
    );
}

/** Tempat pesan berhasil dan pesan kesalahan. Pesan kesalahan dikirim ke sini oleh <Formulir>. */
async function TempatPesan() {
    let pesan = null;
    try {
        pesan = JSON.parse(Buffer.from((await cookies()).get('pesan')?.value ?? '', 'base64url').toString() || 'null');
    } catch {
        // Cookie yang rusak dianggap tidak ada.
    }

    return <div id="tempat-pesan">{typeof pesan?.teks === 'string' && <Pesan teks={pesan.teks} urungkan={Number(pesan.urungkan) || null} />}</div>;
}
