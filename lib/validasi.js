// Pemakaian: const data = periksa(form, { nama: teks(50), jumlah: uang() })
// Setiap aturan menerima isi formulir dan nama isian, lalu mengembalikan nilai bersih atau melempar pesan.
import { Salah } from './salah.js';
import { hariIni, tanggalValid } from './tanggal.js';

const LABEL = {
    password: 'kata sandi', dompet_id: 'dompet', dompet_tujuan_id: 'dompet tujuan', kategori_id: 'kategori', target_id: 'target',
    nilai_target: 'nilai target', saldo_awal: 'saldo awal', jatuh_tempo: 'tanggal', sisa_cicilan: 'sisa cicilan', satuan_cicilan: 'satuan waktu',
};
const besar = (kata) => kata[0].toUpperCase() + kata.slice(1);

export function periksa(form, aturan) {
    const data = {};
    const salah = {};
    for (const [nama, cek] of Object.entries(aturan)) {
        const mentah = form.get(nama);
        const isi = typeof mentah === 'string' ? mentah.trim() : '';
        try {
            data[nama] = cek(isi, besar(LABEL[nama] ?? nama), mentah);
        } catch (pesan) {
            if (typeof pesan !== 'string') throw pesan;
            salah[nama] = pesan;
        }
    }
    if (Object.keys(salah).length) throw new Salah(salah);

    return data;
}

/** boleh(aturan): isian boleh kosong, hasilnya null. */
export const boleh = (aturan) => (isi, label) => (isi === '' ? null : aturan(isi, label));

export const teks = (maks) => (isi, label) => {
    if (isi === '') throw `${label} belum diisi.`;
    if (isi.length > maks) throw `${label} maksimal ${maks} karakter.`;

    return isi;
};

export const email = () => (isi) => {
    if (isi === '') throw 'Email belum diisi.';
    if (isi.length > 255 || !/^[^\s@<>",;:()[\]\\]+@[^\s@<>",;:()[\]\\]+\.[^\s@<>",;:()[\]\\]+$/.test(isi)) throw 'Alamat email belum benar.';

    return isi.toLowerCase();
};

export const angka = (min, maks) => (isi, label) => {
    if (isi === '') throw `${label} belum diisi.`;
    if (!/^-?\d+$/.test(isi)) throw `${label} harus berupa angka bulat.`;
    if (Number(isi) < min) throw `${label} minimal ${min}.`;
    if (Number(isi) > maks) throw `${label} terlalu besar.`;

    return Number(isi);
};

/** "1.500.000" menjadi 1500000. */
export const uang = (min = 1) => (isi, label) => angka(min, 999_999_999_999)(isi.replace(/Rp|\.|\s/g, ''), label);

export const tanggal = ({ takBolehMasaDepan = false } = {}) => (isi, label) => {
    if (isi === '') throw `${label} belum diisi.`;
    if (!tanggalValid(isi)) throw `${label} tidak valid.`;
    if (takBolehMasaDepan && isi > hariIni()) throw `${label} tidak boleh di masa depan.`;

    return isi;
};

/** daftar: semua nilai yang diizinkan. Untuk id, isi dengan id milik keluarga ini supaya milik keluarga lain ditolak. */
export const pilihan = (daftar) => (isi, label) => {
    if (isi === '') throw `${label} belum diisi.`;
    const cocok = daftar.find((nilai) => String(nilai) === isi);
    if (cocok === undefined) throw `${label} yang dipilih tidak tersedia.`;

    return cocok;
};

/** Kata sandi baru beserta ulangannya. bcrypt hanya membaca 72 byte pertama. */
export const sandiBaru = (form) => (_, label, mentah) => {
    const isi = typeof mentah === 'string' ? mentah : '';
    if (isi.length < 8) throw `${label} minimal 8 karakter.`;
    if (Buffer.byteLength(isi) > 72) throw `${label} maksimal 72 karakter.`;
    if (isi !== form.get('password_confirmation')) throw 'Ulangan kata sandi tidak sama.';

    return isi;
};
