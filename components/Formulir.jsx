'use client';
// Semua bagian formulir. Isian mengurus sendiri label, nilai awal, dan pesan kesalahannya.

import Link from 'next/link';
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ikon } from './Ikon';
import { titikRibuan } from '@/lib/tampilan';

const Konteks = createContext({ salah: {}, menunggu: false, isi: {} });

/**
 * aksi: server action dari folder aksi/. tanya: konfirmasi sebelum dikirim.
 * awal: nilai awal isian yang dipakai <Jika>, contoh { jenis: 'keluar' }.
 */
export function Formulir({ aksi, tanya, awal = {}, children, ...lain }) {
    const [{ salah = {} }, kirim, menunggu] = useActionState(aksi, {});
    const [isi, setIsi] = useState(awal);
    const formulir = useRef(null);
    const adaSalah = Object.keys(salah).length > 0;

    // Pilihan bisa sudah diganti pengguna sebelum JavaScript selesai dimuat, jadi baca ulang sekali.
    useEffect(() => {
        const data = new FormData(formulir.current);
        setIsi((lama) => Object.fromEntries(Object.keys(lama).map((nama) => [nama, data.get(nama) ?? lama[nama]])));
    }, []);

    // Setelah ditolak, bawa pengguna ke isian pertama yang salah atau ke pesannya.
    useEffect(() => {
        if (!adaSalah) return;
        const isian = formulir.current?.querySelector('[aria-invalid="true"]');
        if (isian) isian.focus();
        else document.getElementById('tempat-pesan')?.scrollIntoView({ block: 'center' });
    }, [salah, adaSalah]);

    function saatKirim(event) {
        // Dikirim manual supaya React tidak mengosongkan isian saat ada yang salah.
        event.preventDefault();
        if (menunggu || (tanya && !confirm(tanya))) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => kirim(data));
    }

    const pesan = adaSalah && <div className="pesan salah" role="alert">{salah.umum ?? 'Periksa lagi isian yang ditandai.'}</div>;

    return (
        <form ref={formulir} action={kirim} onSubmit={saatKirim} onChange={({ target }) => target.name in awal && setIsi({ ...isi, [target.name]: target.value })} {...lain}>
            <Konteks value={{ salah, menunggu, isi }}>
                {pesan && (typeof document === 'undefined' ? pesan : createPortal(pesan, document.getElementById('tempat-pesan') ?? document.body))}
                {children}
            </Konteks>
        </form>
    );
}

/** Tombol kirim. Mati selama menunggu jawaban server. */
export function Tombol({ kelas = 'btn', children }) {
    const { menunggu } = useContext(Konteks);

    return <button className={kelas} disabled={menunggu} aria-busy={menunggu}>{children}</button>;
}

/** Simpan dan Batal di akhir formulir. */
export const TombolSimpan = ({ batal, children = 'Simpan' }) => (
    <div className="row">
        <Tombol>{children}</Tombol>
        <Link className="alt" href={batal}>Batal</Link>
    </div>
);

/** Isinya hanya tampil dan terkirim jika isian lain bernilai tertentu: <Jika isian="jenis" salahSatu={['masuk']}> */
export function Jika({ isian, salahSatu, children }) {
    const { isi } = useContext(Konteks);

    return salahSatu.includes(isi[isian]) ? children : null;
}

function PesanSalah({ nama }) {
    const { salah } = useContext(Konteks);

    return salah[nama] ? <span className="ov" id={`salah-${nama}`}>{salah[nama]}</span> : null;
}

/** Atribut supaya pembaca layar tahu isian ini salah dan membacakan pesannya. */
function useTanda(nama, ket) {
    const { salah } = useContext(Konteks);
    const penjelas = [ket && `ket-${nama}`, salah[nama] && `salah-${nama}`].filter(Boolean).join(' ');

    return { 'aria-invalid': salah[nama] ? true : undefined, 'aria-describedby': penjelas || undefined };
}

/** tipe: text, email, password, date, atau uang. ket: petunjuk kecil di bawah isian. Atribut lain diteruskan ke <input>. */
export function Isian({ nama, label, tipe = 'text', nilai = '', ket, ...lain }) {
    const tanda = useTanda(nama, ket);
    const [terlihat, setTerlihat] = useState(false);
    const jenis = {
        uang: { 'data-uang': '', type: 'text', inputMode: 'numeric', autoComplete: 'off', defaultValue: nilai === '' || nilai === null ? '' : titikRibuan(nilai), onInput: rapikanUang },
        password: { type: terlihat ? 'text' : 'password' },
    }[tipe] ?? { type: tipe, defaultValue: nilai ?? '' };

    return (
        <div className="isian-bungkus">
            <label className="isian">
                <span>{label}</span>
                <input className="f" name={nama} {...jenis} {...tanda} {...lain} />
            </label>
            {tipe === 'password' && (
                <button type="button" className="txt lihat-sandi" onClick={() => setTerlihat(!terlihat)} aria-label={`${terlihat ? 'Sembunyikan' : 'Lihat'} ${label.toLowerCase()}`}>
                    {terlihat ? 'Sembunyikan' : 'Lihat'}
                </button>
            )}
            {ket && <span className="soft" id={`ket-${nama}`}>{ket}</span>}
            <PesanSalah nama={nama} />
        </div>
    );
}

/** Ketik 1500000, tampil 1.500.000 */
function rapikanUang({ currentTarget: input }) {
    const angka = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    input.value = titikRibuan(angka);
}

/** pilihan: [[nilai, teks], ...] */
export function Pilihan({ nama, label, pilihan, nilai }) {
    const tanda = useTanda(nama);

    return (
        <label className="isian">
            <span>{label}</span>
            <select className="f" name={nama} defaultValue={nilai ?? undefined} {...tanda}>
                {pilihan.map(([kunci, teks]) => <option key={kunci} value={kunci}>{teks}</option>)}
            </select>
            <PesanSalah nama={nama} />
        </label>
    );
}

/** Pilihan bergambar. pilihan: [[nilai, teks, ikon, warna], ...] */
export function PilihanIkon({ nama, label, pilihan, nilai }) {
    const { salah } = useContext(Konteks);

    return (
        <fieldset>
            <legend>{label}</legend>
            <div className="petak">
                {pilihan.map(([kunci, teks, ikon, warna]) => (
                    <label key={kunci}>
                        <input type="radio" name={nama} value={kunci} defaultChecked={kunci === nilai} required aria-describedby={salah[nama] ? `salah-${nama}` : undefined} />
                        <Ikon nama={ikon} warna={warna} />
                        <span>{teks}</span>
                    </label>
                ))}
            </div>
            <PesanSalah nama={nama} />
        </fieldset>
    );
}

/** Sisa cicilan: angka dan satuannya. untuk = baris tagihan atau utang. */
export function IsianCicilan({ untuk, ket }) {
    const tanda = useTanda('sisa_cicilan', true);

    return (
        <fieldset>
            <legend>Sisa cicilan (boleh kosong)</legend>
            <div className="cicilan-isian">
                <input className="f" type="number" name="sisa_cicilan" min="1" max="600" inputMode="numeric" aria-label="Lama sisa cicilan" defaultValue={untuk.sisa_cicilan || ''} {...tanda} />
                <select className="f" name="satuan_cicilan" aria-label="Satuan waktu" defaultValue={untuk.satuan_cicilan ?? 'bulan'}>
                    <option value="bulan">Bulan</option>
                    <option value="tahun">Tahun</option>
                    <option value="hari">Hari</option>
                </select>
            </div>
            <span className="soft" id="ket-sisa_cicilan">{ket} Bulan dan tahun dihitung bayar tiap bulan, hari dihitung bayar tiap hari.</span>
            <PesanSalah nama="sisa_cicilan" />
        </fieldset>
    );
}

export const Centang = ({ nama, nilai = '1', children, ...lain }) => {
    const tanda = useTanda(nama);

    return (
        <div>
            <label className="centang"><input type="checkbox" name={nama} value={nilai} {...tanda} {...lain} /> <span>{children}</span></label>
            <PesanSalah nama={nama} />
        </div>
    );
};

/** Tombol hapus dengan konfirmasi. */
export const Hapus = ({ aksi, tanya, children = 'Hapus' }) => <Formulir aksi={aksi} tanya={tanya}><Tombol kelas="txt">{children}</Tombol></Formulir>;

/** <select> yang langsung mengirim formulirnya saat diganti. */
export const PilihLangsung = ({ children, ...lain }) => <select onChange={(event) => event.target.form.requestSubmit()} {...lain}>{children}</select>;
