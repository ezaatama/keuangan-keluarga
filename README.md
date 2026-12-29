# Keuangan Keluarga (Next.js)

Satu keluarga berbagi satu buku keuangan: transaksi, anggaran, tabungan, tagihan, dan utang. Website ini hanya mencatat, tidak memindahkan uang.

## Menjalankan di komputer sendiri

Butuh Node.js 22.15+ dan MySQL.

1. Isi `DB_PASSWORD` di `.env.local`. Jika filenya belum ada, salin dari `.env.example` dan isi juga `APP_SECRET`.
2. Jalankan:

```bash
npm install
npm run db:siapkan   # membuat tabel yang belum ada, data lama tidak berubah
npm run dev          # buka http://localhost:3000
```

Mau mencoba dengan data contoh? Ganti dulu `DB_DATABASE` ke nama lain (misalnya `keuangan_contoh`), lalu `npm run db:siapkan` dan `npm run db:contoh`.
Isi email tidak dikirim di komputer sendiri, tetapi muncul di terminal.

## Memasang di Netlify

Netlify tidak menyediakan MySQL dan tidak bisa menghubungi MySQL di komputermu, jadi databasenya harus ada di internet.

1. **Database.** Buat database MySQL di layanan hosting, misalnya TiDB Cloud Starter. Pilih wilayah Amerika Serikat bagian timur (N. Virginia) supaya dekat dengan server Netlify.
2. **Isi tabelnya dari komputermu.** Ganti `DB_*` di `.env.local` ke database itu dan `DB_SSL=true`, lalu `npm run db:siapkan`.
   Untuk membawa data lama, ekspor database lama ke file SQL, impor ke database baru, baru jalankan `npm run db:siapkan`.
3. **Kode.** Unggah folder ini ke GitHub. `.env.local` tidak ikut terunggah.
4. **Netlify.** Add new project, pilih repositorinya, lalu isi Environment variables:

| Nama | Isi |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Dari layanan database |
| `DB_SSL` | `true` |
| `APP_SECRET` | Teks acak minimal 32 karakter, lihat `.env.example`. Jangan sama dengan yang di komputermu |
| `APP_URL` | Alamat website, misalnya `https://keuanganku.netlify.app` |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | Dari layanan email SMTP |

5. **Deploy**, lalu coba daftar, verifikasi email, dan catat satu transaksi.

Pengingat jatuh tempo berjalan otomatis setiap hari pukul 07.00 WIB (`netlify/functions/harian.mjs`). Lihat hasilnya di Netlify, menu Functions.
Cadangkan database secara berkala.

Menonaktifkan akun: `npm run akun -- email@contoh.com nonaktif`

## Panduan

- [CLAUDE.md](CLAUDE.md): struktur kode dan aturan
- [DESIGN.md](DESIGN.md): warna, komponen, dan pola halaman
