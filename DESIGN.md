# DESIGN.md

Acuan tampilan. Semua nilai ada di `app/app.css`.
**Jangan menulis warna, ukuran huruf, atau jarak baru langsung di komponen.** Pakai token dan kelas di bawah.

## Prinsip

1. **Ponsel dulu.** Semua halaman harus nyaman di lebar 360px, tanpa geser ke samping.
2. **Angka adalah bintangnya.** Nominal tebal dan rata (`.num`), keterangan kecil dan redup (`.soft`).
3. **Isi di atas kartu putih.** Latar halaman krem, kartu tanpa bayangan dan tanpa garis tepi. Di dalam kartu, baris dipisah garis tipis (`.li`).
   Hanya satu kartu di dasbor yang oranye penuh, yaitu saldo, karena itu angka yang paling dicari.
4. **Satu tombol oranye per halaman**, untuk tindakan utama. Sisanya `.alt` atau `.txt`.
5. **Warna tidak pernah sendirian.** Peringatan selalu disertai kata ("Hampir habis", "Naik 8%").
6. **Hanya data sungguhan.** Tidak ada angka hiasan, foto contoh, atau tombol yang tidak berfungsi.

## Token warna (selalu cerah, tanpa mode gelap)

| Token | Nilai | Untuk |
|---|---|---|
| `--latar` | `#f8f6f3` | Latar halaman |
| `--putih` | `#ffffff` | Kartu, menu samping, isian |
| `--utama` | `#d4410b` | Tombol utama, menu aktif, kartu saldo, garis grafik |
| `--utama-muda` | `#ffeee5` | Kotak sorotan, ikon judul, saat ditunjuk |
| `--hijau` | `#107553` | Uang yang bertambah: pemasukan dan tabungan |
| `--air` | `#86d3ab` | Isi celengan tabungan |
| `--ink`, `--soft` | `#1f1a17`, `#5c534d` | Teks utama, teks keterangan |
| `--line`, `--jalur` | `#e6e0d9` | Garis pemisah, dasar batang progres |
| `--peringatan` | `#8a5200` | Anggaran 80%, jatuh tempo ≤ 3 hari |
| `--bahaya` | `#b42318` | Anggaran 100%, terlambat, kesalahan |
| `--on` | `#ffffff` | Teks di atas `--utama`, `--bahaya`, dan `--ink` |
| `--grafik-1` sampai `--grafik-5` | | Potongan donat, berurutan dari yang terbesar |

Oranye bukan tanda bahaya. Kesalahan dan yang terlewat selalu memakai `--bahaya`.

## Huruf dan ukuran

Plus Jakarta Sans 400 / 600 / 800, cadangan `Segoe UI`. Dipilih karena angkanya jelas dan hurufnya dirancang untuk Jakarta.
Isi 16px, keterangan 14px, `h1` 25-32px, `h2` 18px, `h3` 16px.
Sudut 10px (tombol, isian), 16px (kartu), 12-14px (kotak di dalam kartu). Tinggi sentuh minimal 44px, lebar isi maksimal 1360px, jarak antarkartu 20px.

## Kelas

| Kelas | Fungsi |
|---|---|
| `.in` | Pembungkus isi dengan lebar maksimal |
| `.sec` | Kartu putih berisi isi halaman. `.sec.two`: setiap `<section>` menjadi kartu sendiri |
| `.two` | Kolom yang otomatis menjadi satu di ponsel |
| `.row`, `.row.sp` | Sebaris; `sp` mendorong ke kiri dan kanan |
| `.li` | Satu baris daftar |
| `.btn`, `.alt`, `.txt` | Tombol utama, kedua, dan teks |
| `.bar`, `.bar.h`, `.bar.w`, `.bar.o` | Progres: normal, tabungan, hampir habis, habis |
| `.wn`, `.ov` | Teks peringatan, teks bahaya |
| `.naik` | Nominal pemasukan |
| `.panel` | Kartu di dasbor |
| `.angka`, `.stat`, `.stat.pokok` | Baris kartu angka. `.pokok` = kartu saldo berwarna oranye |
| `.papan`, `.papan-tren`, `.papan-isi` | Susunan kartu di dasbor |
| `.donat`, `.meter`, `.keadaan` | Pembagian kategori, setengah lingkaran anggaran, dan jumlah per keadaan |
| `.wal`, `.sorot` | Kotak oranye muda di dalam kartu |
| `.kerangka`, `.sisi`, `.atas`, `.menu` | Kerangka halaman: menu samping, bilah atas |
| `.perhatian` | Tautan ke hal yang perlu ditindak hari ini |
| `.celengan` | Lingkaran yang terisi sesuai persen target |
| `.baris-ikon` | Baris dengan ikon atau avatar di kiri |
| `.empty` | Pesan kosong untuk bagian kecil |
| `.two.rapat` | Kolom berisi `.li` langsung, tanpa jarak antarbaris |
| `.sempit` | Kartu formulir, lebar maksimal 640px |

## Komponen

| Komponen | File di `components/` | Contoh |
|---|---|---|
| `<Halaman>` | Halaman.jsx | `<Halaman judul="Transaksi" menu="transaksi">...</Halaman>`, kerangka semua halaman |
| `<HalamanAuth>` | Halaman.jsx | Khusus halaman sebelum masuk |
| `<Kepala>` | Bagian.jsx | `<Kepala ikon="transaksi" judul="Transaksi" ket="...">tombol</Kepala>` |
| `<Avatar>` | Bagian.jsx | `<Avatar id={a.id} nama={a.nama} />`, warnanya tetap untuk orang yang sama |
| `<SisaWaktu>` | Bagian.jsx | `<SisaWaktu tanggal={t.jatuh_tempo} />`, berwarna mulai 3 hari sebelumnya |
| `<Kosong>` | Bagian.jsx | Daftar kosong bergambar celengan |
| `<Ikon>` | Ikon.jsx | `<Ikon nama="tagihan" warna={1} />`, tanpa `warna` berarti tanpa kotak |
| `<Formulir>` | Formulir.jsx | `<Formulir className="in sec sempit" aksi={simpanDompet.bind(null, id)}>` |
| `<Isian>` | Formulir.jsx | `<Isian nama="jumlah" label="Jumlah (Rp)" tipe="uang" nilai={x} ket="..." />` |
| `<Pilihan>` | Formulir.jsx | `<Pilihan nama="jenis" label="Jenis" pilihan={[[nilai, teks]]} nilai={x} />` |
| `<PilihanIkon>` | Formulir.jsx | Pilihan bergambar: `[[nilai, teks, ikon, warna]]` |
| `<IsianCicilan>` | Formulir.jsx | Sisa cicilan dalam hari, bulan, atau tahun |
| `<Jika>` | Formulir.jsx | Isian yang hanya tampil untuk pilihan tertentu |
| `<TombolSimpan>`, `<Tombol>`, `<Hapus>` | Formulir.jsx | Simpan dan Batal, tombol kirim, hapus dengan konfirmasi |
| `rupiah(angka)` | lib/tampilan.js | `Rp1.500.000` |

`<Isian>` dan `<Pilihan>` sudah mengurus label, pesan kesalahan, dan pembaca layar.

## Ikon dan ilustrasi

- Ikon hanya dari `<Ikon>`. Tambah ikon baru di `components/Ikon.jsx`, jangan memasang library lain.
- Ikon kategori, tagihan, dan target dipilih dari namanya oleh `ikonUntuk(nama)` di `lib/tampilan.js`. Tambah kata di sana.
- Ikon selalu ditemani kata. Satu-satunya pengecualian adalah lonceng, yang memakai `aria-label`.
- Ilustrasi ada di `public/img`: `rumah.svg` (menu samping admin dan halaman masuk), `celengan.svg` (daftar kosong), `favicon.svg` (juga logo di menu).
- Menu ada di sisi kiri mulai lebar 960px, dan di bawah layar pada ponsel dan tablet. Maksimal enam menu supaya muat di 360px.

## Pola halaman

- Dasbor, dari atas: sapaan dan hal yang perlu ditindak, empat kartu angka, grafik saldo dan donat kategori,
  lalu transaksi, anggaran, tagihan, dan tabungan.
- Halaman daftar: `<Kepala>` berisi tombol utama, lalu `.in.sec` berisi `.li`.
- Halaman formulir: `<Kepala>`, lalu `Formulir className="in sec sempit"` berisi isian, `.btn` Simpan, dan `.alt` Batal.
- Halaman masuk, daftar, dan kata sandi: `<HalamanAuth>` berisi `Formulir className="auth-form"` dan `.auth-pindah`. Di laptop layar terbagi dua,
  di ponsel grafik mengecil di atas formulir. Garis perjalanan saldo adalah ciri visual website ini, sama dengan di dasbor.
- Daftar kosong selalu punya kalimat (`<Kosong>` atau `.empty`) yang menyebut langkah berikutnya.

## Bahasa

Indonesia, singkat, kata kerja di depan ("Catat transaksi", "Atur batas"). Sapaan "kamu".
Uang `Rp1.500.000`, tanggal `28 Des 2026`. Pesan kesalahan menyebut cara memperbaikinya.
