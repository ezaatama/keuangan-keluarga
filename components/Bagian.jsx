// Bagian kecil yang dipakai di banyak halaman.
import Link from 'next/link';
import { HARI_PENGINGAT } from '@/lib/konstanta';
import { hariIni, selisihHari, teksSisaWaktu, teksTanggal } from '@/lib/tanggal';
import { Ikon } from './Ikon';

/** Pita judul halaman. children = tombol utama. */
export const Kepala = ({ judul, ket, ikon, children }) => (
    <div className="head">
        <div className="in row sp">
            <div className="kepala-judul">
                {ikon && <Ikon nama={ikon} />}
                <div>
                    <h1>{judul}</h1>
                    {ket && <p>{ket}</p>}
                </div>
            </div>
            {children && <div className="row">{children}</div>}
        </div>
    </div>
);

/** Inisial anggota. Warnanya tetap untuk orang yang sama. Namanya selalu tertulis di dekatnya. */
export const Avatar = ({ id, nama }) => <span className={`avatar warna-${id % 4}`} aria-hidden="true">{[...nama][0]?.toUpperCase()}</span>;

/** Daftar kosong. children = kalimat yang menyebut langkah berikutnya. */
export const Kosong = ({ children }) => (
    <div className="kosong">
        <img src="/img/celengan.svg" alt="" width="136" height="104" />
        <p>{children}</p>
    </div>
);

/** Sisa waktu sampai jatuh tempo, dengan warna peringatan mulai 3 hari sebelumnya. */
export function SisaWaktu({ tanggal }) {
    const hari = selisihHari(hariIni(), tanggal);

    return <span className={hari < 0 ? 'ov' : hari <= HARI_PENGINGAT ? 'wn' : 'soft'}>{teksSisaWaktu(tanggal)}, {teksTanggal(tanggal)}</span>;
}

/** Tombol pindah halaman. alamat: fungsi dari nomor halaman ke tautan. */
export function PindahHalaman({ halaman, total, perHalaman, alamat }) {
    const terakhir = Math.ceil(total / perHalaman);
    if (terakhir <= 1) return null;

    return (
        <div className="row sp" style={{ marginTop: 16 }} role="navigation" aria-label="Halaman daftar">
            {halaman > 1 ? <Link className="alt" href={alamat(halaman - 1)}>Lebih baru</Link> : <span />}
            <span className="soft">Halaman {halaman} dari {terakhir}</span>
            {halaman < terakhir ? <Link className="alt" href={alamat(halaman + 1)}>Lebih lama</Link> : <span />}
        </div>
    );
}
