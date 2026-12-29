'use client';

// Tampil saat server gagal, misalnya database tidak bisa dihubungi. Rinciannya ada di log server.
export default function Kesalahan() {
    return (
        <main>
            <div className="head"><div className="in"><h1>Ada gangguan</h1><p>Data belum bisa dibuka. Catatanmu tidak berubah.</p></div></div>
            <div className="in sec"><button className="btn" onClick={() => location.reload()}>Coba lagi</button></div>
        </main>
    );
}
