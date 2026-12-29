# CLAUDE.md: panduan untuk programmer dan AI

Website pencatatan keuangan keluarga. Next.js 16 (App Router), JavaScript, MySQL lewat `mysql2`, CSS biasa. Tanpa TypeScript, ORM, atau Tailwind.
Tampilan wajib mengikuti [DESIGN.md](DESIGN.md).

## Perintah

```bash
npm run dev            # buka http://localhost:3000
npm test               # aturan uang dan hak akses, memakai database sementara keuangan_keluarga_test_*
npm run test:halaman   # membangun website lalu membuka semua halaman untuk setiap peran
npm run db:siapkan     # membuat tabel yang belum ada
```

## Alur satu permintaan

```
Membuka halaman : app/<alamat>/page.jsx -> wajibAnggota() -> lib/data.js, lib/hitung.js -> components
Mengirim formulir: <Formulir aksi> -> aksi/<menu>.js -> wajibAnggota() -> periksa() -> lib/transaksi.js -> selesai()
```

| Folder | Isi |
|---|---|
| `app/` | Satu folder per alamat. `formulir.jsx` dipakai bersama oleh halaman tambah (`create`) dan ubah (`[id]/edit`) |
| `aksi/` | Server action per menu: cek hak akses, validasi, simpan, pesan |
| `components/` | Bagian tampilan. Hanya file berawalan `'use client'` yang berjalan di browser |
| `lib/sesi.js` | Siapa yang masuk dan apa yang boleh dibuka |
| `lib/transaksi.js` | Satu-satunya yang menulis transaksi. Mencegah saldo minus |
| `lib/hitung.js` | Saldo, terpakai, terkumpul, grafik |
| `lib/notifikasi.js` | Peringatan anggaran 80%/100% dan pengingat jatuh tempo |
| `lib/validasi.js`, `lib/aturan.js` | Aturan isian formulir |
| `lib/db.js` | `q`, `satu`, `tambah`, `ubah`, `dalamTransaksi` |
| `skrip/skema.sql` | Semua tabel beserta penjelasan kolomnya |

## Aturan yang tidak boleh dilanggar

1. **Baris pertama setiap halaman, route, dan aksi adalah `wajibAnggota(...)` atau `wajibMasuk()`.** Menyembunyikan tombol saja tidak cukup.
2. **Data antarkeluarga terpisah.** Setiap SQL untuk data keluarga memakai `keluarga_id = ?`. Baris dari id di alamat diambil dengan `cari(tabel, anggota, id)`.
   Id dari isian formulir diperiksa dengan `pilihan(...)` berisi id milik keluarga itu.
3. **Nilai tidak pernah ditempel ke teks SQL.** Selalu lewat tanda tanya: `q('... WHERE id = ?', [id])`.
4. **Saldo dan sisa selalu dihitung**, tidak pernah disimpan di kolom.
5. **Transaksi hanya ditulis lewat `lib/transaksi.js`.**
6. **Uang adalah bilangan bulat rupiah, tanggal adalah teks `2026-12-28` WIB.** Pakai fungsi di `lib/tanggal.js`, jangan `new Date()`.
7. Setelah mengubah kode, `npm test` dan `npm run test:halaman` harus lulus. Test di `hak-akses.test.js` tidak boleh dihapus.

## Istilah

| Istilah | Arti |
|---|---|
| jenis transaksi | `masuk`, `keluar`, `transfer`, `setor` (setoran tabungan, bukan pengeluaran) |
| peran | `admin`, `anggota`, `anak` |
| `periode_tagihan` | Jatuh tempo yang dibayar oleh sebuah transaksi |
| `anggaran.bulan` | Batas berlaku mulai bulan itu sampai diganti |
| `jatuh_tempo` | Batas bayar **berikutnya**, maju otomatis setelah dibayar jika cicilan |
| `sisa_cicilan`, `satuan_cicilan` | Berapa kali bayar lagi (`hari` / `bulan`). Null = bukan cicilan |
| `kategori.kode` | `cicilan` / `pelunasan`, dipakai otomatis oleh menu utang |

## Contoh: menambah kolom "warna" pada dompet

1. Jalankan `ALTER TABLE dompet ADD warna VARCHAR(10) NULL` di database, dan tambahkan kolomnya di `skrip/skema.sql`.
2. Tambahkan `warna: boleh(teks(10))` di `simpanDompet`, file `aksi/keluarga.js`.
3. Tambahkan `<Isian nama="warna" label="Warna" nilai={dompet.warna} />` di `app/dompet/formulir.jsx`.
4. Tambahkan test, lalu jalankan `npm test`.
