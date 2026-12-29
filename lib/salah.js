/** Kesalahan yang ditampilkan di formulir: { nama_isian: 'pesan' }. Kunci "umum" tampil di atas formulir. */
export class Salah extends Error {
    constructor(salah) {
        super(JSON.stringify(salah));
        this.salah = typeof salah === 'string' ? { umum: salah } : salah;
    }
}
