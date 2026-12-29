# DESIGN.md

Acuan tampilan. Sumbernya `Prototipe keuangan keluarga.html`. Semua nilai ada di `app/app.css`.
**Jangan menulis warna, ukuran huruf, atau jarak baru langsung di komponen.** Pakai token dan kelas di bawah.

## Prinsip

1. **Ponsel dulu.** Semua halaman harus nyaman di lebar 360px, tanpa geser ke samping.
2. **Angka adalah bintangnya.** Nominal tebal dan rata (`.num`), keterangan kecil dan redup (`.soft`).
3. **Daftar, bukan kartu.** Isi dipisah garis tipis (`.li`), tanpa bayangan dan tanpa kotak bergaris.
   Hanya dasbor yang memakai `.panel`: warnanya menandai topik (hangat = tagihan, segar = tabungan), bukan hiasan.
   Jangan membuat semua panel seragam, karena itu yang membuat dasbor terasa kaku.
4. **Satu tombol magenta per halaman**, untuk tindakan utama. Sisanya `.alt` atau `.txt`.
5. **Warna tidak pernah sendirian.** Peringatan selalu disertai kata ("Hampir habis", "Terlambat 2 hari").

## Token warna (selalu cerah, tanpa mode gelap)

| Token | Nilai | Untuk |
|---|---|---|
| `--land` | `#fbfbf2` | Latar halaman |
| `--putih` | `#ffffff` | Panel dan kotak dompet di dasbor |
| `--hangat` | `#fff3e6` | Panel tagihan di dasbor |
| `--segar`, `--air` | `#e8f8ee`, `#86d3ab` | Panel dan isi celengan tabungan |
| `--jalur` | hitam 12% | Dasar batang progres di atas panel berwarna |
| `--sea` | `#bfe3ee` | Pita atas: header, `.head`, `.hero` |
| `--deep` | `#7fc3d8` | Isi grafik, batang progres, pengeluaran di dasbor |
| `--hijau` | `#107553` | Uang yang bertambah: pemasukan dan tabungan |
| `--ink` | `#13242e` | Teks utama |
| `--soft` | `#46585f` | Teks keterangan |
| `--line` | `#d5d8c8` | Garis pemisah |
| `--brown` | `#a8551b` | Peringatan 80%, jatuh tempo ≤ 3 hari |
| `--mag` | `#d6127e` | Tombol utama, menu aktif, 100%, terlambat, kesalahan |
| `--on` | `#ffffff` | Teks di atas `--mag` |

## Huruf dan ukuran

Overpass 400 / 600 / 800, cadangan `Segoe UI`. Isi 16px, keterangan 14px, `h1` 32-44px, `h2` 23px, `h3` 17px.
Sudut 12px (tombol, isian), 28px (panel), tinggi sentuh minimal 44px, lebar isi maksimal 1240px, jarak antarbagian 32px.

## Kelas

| Kelas | Fungsi |
|---|---|
| `.in` | Pembungkus isi dengan lebar maksimal |
| `.sec` | Bagian isi halaman |
| `.two` | Kolom yang otomatis menjadi satu di ponsel |
| `.row`, `.row.sp` | Sebaris; `sp` mendorong ke kiri dan kanan |
| `.li` | Satu baris daftar |
| `.btn`, `.alt`, `.txt` | Tombol utama, kedua, dan teks |
| `.bar`, `.bar.h`, `.bar.w`, `.bar.o` | Progres: normal, tabungan, hampir habis, habis |
| `.wn`, `.ov` | Teks peringatan, teks bahaya |
| `.naik` | Nominal pemasukan |
| `.panel` + `.putih` / `.hangat` / `.segar` / `.polos` | Panel dasbor tanpa garis tepi |
| `.papan`, `.papan-baris` | Susunan panel di dasbor |
| `.perhatian` | Tautan ke hal yang perlu ditindak hari ini |
| `.celengan` | Lingkaran yang terisi sesuai persen target |
| `.baris-ikon` | Baris dengan ikon atau avatar di kiri |
| `.empty` | Pesan kosong untuk bagian kecil |
| `.two.rapat` | Kolom berisi `.li` langsung, tanpa jarak antarbaris |
| `.sempit` | Halaman formulir, lebar isian maksimal 520px |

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
- Ilustrasi ada di `public/img`: `rumah.svg` (dasbor dan halaman masuk), `celengan.svg` (daftar kosong), `favicon.svg`.
- Menu ada di atas pada laptop dan di bawah layar pada ponsel. Maksimal enam menu supaya muat di 360px.

## Pola halaman

- Dasbor, dari atas: sapaan dan hal yang perlu ditindak, saldo dan tombol catat, grafik melengkung
  (`components/Grafik.jsx`), lalu panel uang bulan ini, tagihan, tabungan, transaksi, dan anggaran.
- Halaman daftar: `<Kepala>` berisi tombol utama, lalu `.in.sec` berisi `.li`.
- Halaman formulir: `<Kepala>`, lalu `Formulir className="in sec sempit"` berisi isian, `.btn` Simpan, dan `.alt` Batal.
- Halaman masuk, daftar, dan kata sandi: `<HalamanAuth>` berisi `Formulir className="auth-form"` dan `.auth-pindah`. Di laptop layar terbagi dua,
  di ponsel grafik mengecil di atas formulir. Grafik langkah saldo adalah ciri visual website ini, sama dengan di dasbor.
- Daftar kosong selalu punya kalimat (`<Kosong>` atau `.empty`) yang menyebut langkah berikutnya.

## Bahasa

Indonesia, singkat, kata kerja di depan ("Catat transaksi", "Atur batas"). Sapaan "kamu".
Uang `Rp1.500.000`, tanggal `28 Des 2026`. Pesan kesalahan menyebut cara memperbaikinya.
