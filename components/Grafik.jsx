'use client';

import { useState } from 'react';
import { garisHalus, rupiah } from '@/lib/tampilan';

/** Grafik saldo di dasbor. data: dari saldoHarian(). Geser untuk melihat saldo tiap hari. */
export function Grafik({ data }) {
    const [pilih, setPilih] = useState(null); // nomor hari yang sedang ditunjuk

    // Saldo harian menjadi titik SVG. Lebar 1000, tinggi 150, 10 sisi atas dikosongkan.
    const saldo = data.map((hari) => hari.saldo);
    const maks = Math.max(1, ...saldo);
    const min = Math.min(0, ...saldo);
    const tinggi = saldo.map((s) => 150 - ((s - min) / (maks - min)) * 140);
    const terakhir = data.length - 1;
    const garis = garisHalus(tinggi.map((y, i) => [(i / terakhir) * 1000, y]));
    const rumah = tempatRumah(tinggi);

    const saatGeser = ({ clientX, currentTarget }) => {
        const kotak = currentTarget.getBoundingClientRect();
        setPilih(Math.max(0, Math.min(terakhir, Math.round(((clientX - kotak.left) / kotak.width) * terakhir))));
    };

    return (
        <>
            <div className="grafik" onPointerMove={saatGeser} onPointerLeave={() => setPilih(null)}>
                <img className="rumah" src="/img/rumah.svg" alt="" width="240" height="130" style={{ left: `${rumah.kiri}%`, bottom: 146 - rumah.tanah }} />
                <svg viewBox="0 0 1000 150" preserveAspectRatio="none" role="img" aria-label={`Grafik saldo ${data.length} hari, dari ${rupiah(saldo[0])} menjadi ${rupiah(saldo[terakhir])}`}>
                    <path className="grafik-isi" d={`${garis}V150H0Z`} />
                    <path className="grafik-garis" d={garis} />
                </svg>
                {pilih !== null && <span className="grafik-titik" style={{ left: `${(pilih / terakhir) * 100}%`, top: tinggi[pilih] }} />}
            </div>
            <div className="grafik-kaki">
                <div className="in row sp">
                    <span>{data[0].tanggal}</span>
                    <span id="grafik-ket">{pilih === null ? 'Geser di grafik untuk melihat saldo tiap hari' : `${data[pilih].tanggal}: ${rupiah(data[pilih].saldo)}`}</span>
                    <span>Hari ini</span>
                </div>
            </div>
        </>
    );
}

/** Rumah berdiri di 18 hari yang saldonya paling rata, di belakang bukit grafik supaya tidak melayang. */
function tempatRumah(tinggi) {
    let terbaik = null;
    for (let i = 4; i <= tinggi.length - 22; i++) {
        const y = tinggi.slice(i, i + 18);
        const tanah = Math.max(...y);
        const miring = tanah - Math.min(...y);
        if (!terbaik || miring <= terbaik.miring) terbaik = { miring, tanah, kiri: ((i + 8.5) / (tinggi.length - 1)) * 100 };
    }

    return terbaik;
}
