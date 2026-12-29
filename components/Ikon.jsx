/** Ikon dua lapis: class="t" diberi warna tipis. Tambah ikon baru di sini. */
const GAMBAR = {
    // Halaman
    rumah: '<path class="t" d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M10 20.5V15h4v5.5"/>',
    transaksi: '<path class="t" d="M5 3h14v18l-2.3-1.5L14.3 21 12 19.5 9.7 21l-2.4-1.5L5 21z"/><path d="M9 8h6M9 12h6"/>',
    anggaran: '<circle class="t" cx="12" cy="12" r="9"/><path d="M12 3v9l6.5 6"/>',
    tabungan: '<path class="t" d="M4 12c0-3.3 3.3-5.5 7.5-5.5 1 0 2 .1 2.9.4L17.5 5v3.4c.9.7 1.5 1.5 1.9 2.4h2.1v4h-2.3c-.5.9-1.2 1.6-2.2 2.2V20h-3v-1.6c-.8.1-3.2.1-4 0V20H7v-2.7C5.2 16.2 4 14.3 4 12z"/><path d="M9.5 9.5c1.2-.4 2.5-.5 3.8-.2M16 12h.01"/>',
    tagihan: '<rect class="t" x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    keluarga: '<circle class="t" cx="8.5" cy="8" r="3.5"/><path class="t" d="M2.5 20c0-3.5 2.5-6 6-6s6 2.5 6 6z"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M16.5 14.5c3 0 5 2 5 5.5H18"/>',
    notifikasi: '<path class="t" d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10z"/><path d="M10 20h4"/>',
    // Jenis transaksi
    masuk: '<path class="t" d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5z" stroke="none"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M12 3v12M8 11l4 4 4-4"/>',
    keluar: '<path class="t" d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5z" stroke="none"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M12 15V3M8 7l4-4 4 4"/>',
    transfer: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
    // Dompet
    tunai: '<rect class="t" x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="3"/>',
    rekening: '<rect class="t" x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>',
    ewallet: '<rect class="t" x="6.5" y="2" width="11" height="20" rx="3"/><path d="M11 18.5h2"/>',
    // Kategori, tagihan, dan target
    belanja: '<path class="t" d="M3.5 10h17l-1.8 9a2 2 0 0 1-2 1.5H7.3a2 2 0 0 1-2-1.5z"/><path d="M8 10l3-6M16 10l-3-6M9.5 14v3M14.5 14v3"/>',
    sekolah: '<path class="t" d="M12 5L2 10l10 5 10-5z"/><path d="M6 12.5V17c3 2.5 9 2.5 12 0v-4.5M22 10v5"/>',
    transportasi: '<path class="t" d="M4 12l1.8-5a2.5 2.5 0 0 1 2.4-1.5h7.6A2.5 2.5 0 0 1 18.2 7L20 12v6H4z"/><path d="M4 12h16M7.5 15h.01M16.5 15h.01M6 18v2M18 18v2"/>',
    listrik: '<path class="t" d="M13 2.5l-8 11h6l-1 8 9-12h-6.5z"/>',
    internet: '<path d="M2.5 9.5c5.5-5 13.5-5 19 0M6 13.5c3.5-3 8.5-3 12 0M9.5 17c1.5-1.2 3.5-1.2 5 0M12 20h.01"/>',
    hiburan: '<path class="t" d="M3 7h18v3.5a1.5 1.5 0 0 0 0 3V17H3v-3.5a1.5 1.5 0 0 0 0-3z"/><path d="M14 9v1M14 12v1M14 15v.5"/>',
    jajan: '<path class="t" d="M6.5 10a5.5 5.5 0 0 1 11 0z"/><path d="M7.5 10L12 21l4.5-11M5.5 10h13"/>',
    kesehatan: '<path class="t" d="M12 20.5S3.5 15.5 3.5 9.3A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.3c0 6.2-8.5 11.2-8.5 11.2z"/><path d="M12 10v5M9.5 12.5h5"/>',
    cicilan: '<path class="t" d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M10 17l5-5M10 12.5h.01M15 16.5h.01"/>',
    gaji: '<rect class="t" x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M3 13h18M12 12v2.5"/>',
    liburan: '<path class="t" d="M2.5 19.5L9 9l4 6 2.5-3.5 6 8z"/><circle cx="17" cy="6.5" r="2.5"/>',
    darurat: '<path class="t" d="M12 3l8 3v6c0 5-3.5 7.8-8 9.5C7.5 19.8 4 17 4 12V6z"/><path d="M9 12l2 2 4-4"/>',
    sepeda: '<circle class="t" cx="6" cy="16" r="4"/><circle class="t" cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l3.5 8H6M8.5 8h3M15 8l-.6-2.5H17"/>',
    lain: '<path class="t" d="M3.5 4.5h8L21 14l-7 7-10.5-10.5z"/><path d="M8 9h.01"/>',
    // Tanda
    peringatan: '<path class="t" d="M12 4L2.5 20h19z"/><path d="M12 10v4.5M12 17.3h.01"/>',
};

/** Isi warna (0-3) untuk menaruhnya di kotak berwarna. Selalu hiasan bagi pembaca layar, jadi tulis juga katanya. */
export function Ikon({ nama, warna = null }) {
    const svg = <svg className="ikon" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GAMBAR[nama] }} />;

    return warna === null ? svg : <span className={`kotak-ikon warna-${warna}`}>{svg}</span>;
}
