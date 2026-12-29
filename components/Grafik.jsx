'use client';

import { useState } from 'react';
import { garisHalus, rupiah, rupiahPendek } from '@/lib/tampilan';

const TINGGI = 280; // sama dengan .grafik svg di app.css

/** Grafik saldo di dasbor. data: dari saldoHarian(). Geser atau tekan tombol panah untuk melihat saldo tiap hari. */
export function Grafik({ data }) {
    const [hari, setHari] = useState(data.length);
    const [pilih, setPilih] = useState(null); // nomor hari yang ditunjuk, null = hari ini

    // Saldo harian menjadi titik SVG. Lebar 1000, tinggi TINGGI.
    const tampil = data.slice(-hari);
    const saldo = tampil.map((h) => h.saldo);
    const maks = Math.max(1, ...saldo);
    const min = Math.min(0, ...saldo);
    const tinggi = saldo.map((s) => TINGGI - ((s - min) / (maks - min)) * TINGGI);
    const terakhir = tampil.length - 1;
    const garis = garisHalus(tinggi.map((y, i) => [(i / terakhir) * 1000, y]));
    const aktif = pilih ?? terakhir;
    const kiri = `${(aktif / terakhir) * 100}%`;

    const saatGeser = ({ clientX, currentTarget }) => {
        const kotak = currentTarget.getBoundingClientRect();
        setPilih(Math.max(0, Math.min(terakhir, Math.round(((clientX - kotak.left) / kotak.width) * terakhir))));
    };

    return (
        <>
            <div className="panel-kepala">
                <h2>Perjalanan saldo</h2>
                <div className="saring" role="group" aria-label="Rentang grafik">
                    {[7, 30, 60].map((n) => <button key={n} type="button" aria-pressed={hari === n} onClick={() => { setHari(n); setPilih(null); }}>{n} hari</button>)}
                </div>
            </div>
            <div className="grafik-bungkus">
                <div className="grafik" onPointerMove={saatGeser} onPointerLeave={() => setPilih(null)}>
                    {maks - min > 1 && [maks, (maks + min) / 2, min].map((nilai, i) => <p key={i} className="grafik-skala num" style={{ top: (i * TINGGI) / 2 }} aria-hidden="true">{rupiahPendek(nilai)}</p>)}
                    <svg viewBox={`0 0 1000 ${TINGGI}`} preserveAspectRatio="none" role="img" aria-label={`Grafik saldo ${tampil.length} hari, dari ${rupiah(saldo[0])} menjadi ${rupiah(saldo[terakhir])}`}>
                        <linearGradient id="pudar" x2="0" y2="1"><stop stopColor="var(--utama)" stopOpacity=".28" /><stop offset="1" stopColor="var(--utama)" stopOpacity=".03" /></linearGradient>
                        <path fill="url(#pudar)" d={`${garis}V${TINGGI}H0Z`} />
                        <path className="grafik-garis" d={garis} />
                    </svg>
                    {/* Tidak terlihat: membuat grafik bisa dipakai lewat tombol panah dan pembaca layar. */}
                    <input
                        className="sr" type="range" min="0" max={terakhir} value={aktif} aria-label="Saldo tiap hari"
                        aria-valuetext={`${tampil[aktif].tanggal}: ${rupiah(saldo[aktif])}`}
                        onChange={(event) => setPilih(Number(event.target.value))} onBlur={() => setPilih(null)}
                    />
                    <span className="grafik-tegak" style={{ left: kiri }} />
                    <span className="grafik-titik" style={{ left: kiri, top: tinggi[aktif] }} />
                    <span className="grafik-nilai" style={{ left: `clamp(74px, ${kiri}, calc(100% - 74px))` }}>{aktif === terakhir ? 'Hari ini' : tampil[aktif].tanggal}<b className="num">{rupiah(saldo[aktif])}</b></span>
                </div>
                <div className="grafik-kaki"><span>{tampil[0].tanggal}</span><span>Hari ini</span></div>
            </div>
        </>
    );
}
