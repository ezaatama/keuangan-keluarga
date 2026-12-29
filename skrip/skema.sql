-- Semua tabel. Aman dijalankan berulang: tabel yang sudah ada tidak disentuh.
-- Uang selalu BIGINT rupiah. Saldo dan sisa TIDAK disimpan, selalu dihitung dari tabel transaksi.
-- Nama tabelnya sama dengan versi Laravel, jadi database lama bisa langsung dipakai. Yang baru hanya sesi dan percobaan.

CREATE TABLE IF NOT EXISTS pengguna (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    email_verified_at DATETIME NULL,
    password VARCHAR(255) NOT NULL,
    dinonaktifkan_pada DATETIME NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS keluarga (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(255) NOT NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS anggota_keluarga (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    pengguna_id BIGINT UNSIGNED NULL, -- kosong jika orangnya sudah menghapus akun; catatan transaksinya tetap ada
    peran VARCHAR(10) NOT NULL, -- admin, anggota, anak
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    deleted_at DATETIME NULL, -- terisi = sudah dikeluarkan
    UNIQUE KEY (keluarga_id, pengguna_id),
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE,
    FOREIGN KEY (pengguna_id) REFERENCES pengguna (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS sesi (
    id CHAR(64) PRIMARY KEY, -- sidik jari token di cookie
    pengguna_id BIGINT UNSIGNED NOT NULL,
    keluarga_id BIGINT UNSIGNED NULL, -- keluarga yang sedang dibuka
    kedaluwarsa DATETIME NOT NULL,
    KEY (kedaluwarsa),
    FOREIGN KEY (pengguna_id) REFERENCES pengguna (id) ON DELETE CASCADE
);

-- Hitungan untuk membatasi percobaan masuk, daftar, dan kirim email.
CREATE TABLE IF NOT EXISTS percobaan (
    kunci CHAR(64) PRIMARY KEY,
    jumlah INT NOT NULL,
    sampai DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS dompet (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    nama VARCHAR(255) NOT NULL,
    jenis VARCHAR(10) NOT NULL, -- tunai, rekening, ewallet
    saldo_awal BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE
);

-- Dompet mana saja yang dibagikan ke anak.
CREATE TABLE IF NOT EXISTS dompet_anak (
    dompet_id BIGINT UNSIGNED NOT NULL,
    anggota_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (dompet_id, anggota_id),
    FOREIGN KEY (dompet_id) REFERENCES dompet (id) ON DELETE CASCADE,
    FOREIGN KEY (anggota_id) REFERENCES anggota_keluarga (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS kategori (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    nama VARCHAR(255) NOT NULL,
    jenis VARCHAR(10) NOT NULL, -- masuk, keluar
    kode VARCHAR(20) NULL, -- cicilan / pelunasan: dipakai otomatis oleh menu utang
    diarsipkan TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS anggaran (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    kategori_id BIGINT UNSIGNED NOT NULL,
    bulan CHAR(7) NOT NULL, -- contoh: 2026-12
    batas BIGINT NOT NULL, -- 0 = tanpa batas
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    UNIQUE KEY (kategori_id, bulan),
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE,
    FOREIGN KEY (kategori_id) REFERENCES kategori (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS target_tabungan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    nama VARCHAR(255) NOT NULL,
    nilai_target BIGINT NOT NULL,
    tenggat DATE NOT NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tagihan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    kategori_id BIGINT UNSIGNED NOT NULL,
    nama VARCHAR(255) NOT NULL,
    jumlah BIGINT NOT NULL,
    jatuh_tempo DATE NOT NULL,
    hari_tempo TINYINT UNSIGNED NOT NULL, -- tanggal asli (1-31), supaya tanggal 31 kembali ke 31 setelah Februari
    berulang TINYINT(1) NOT NULL,
    lunas_pada DATETIME NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    sisa_cicilan SMALLINT UNSIGNED NULL, -- berapa kali bayar lagi, NULL = bukan cicilan
    satuan_cicilan VARCHAR(5) NULL, -- hari = dibayar tiap hari, bulan = tiap bulan
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE,
    FOREIGN KEY (kategori_id) REFERENCES kategori (id)
);

CREATE TABLE IF NOT EXISTS utang (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    pihak VARCHAR(255) NOT NULL,
    jenis VARCHAR(10) NOT NULL, -- utang, piutang
    pokok BIGINT NOT NULL,
    jatuh_tempo DATE NOT NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    sisa_cicilan SMALLINT UNSIGNED NULL,
    satuan_cicilan VARCHAR(5) NULL,
    hari_tempo TINYINT UNSIGNED NULL,
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transaksi (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    dicatat_oleh BIGINT UNSIGNED NOT NULL,
    jenis VARCHAR(10) NOT NULL, -- masuk, keluar, transfer, setor
    jumlah BIGINT NOT NULL,
    tanggal DATE NOT NULL,
    catatan VARCHAR(255) NULL,
    dompet_id BIGINT UNSIGNED NOT NULL,
    dompet_tujuan_id BIGINT UNSIGNED NULL, -- hanya transfer
    kategori_id BIGINT UNSIGNED NULL, -- hanya masuk dan keluar
    target_id BIGINT UNSIGNED NULL, -- hanya setor
    tagihan_id BIGINT UNSIGNED NULL,
    periode_tagihan DATE NULL, -- jatuh tempo yang dibayar oleh transaksi ini
    utang_id BIGINT UNSIGNED NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    deleted_at DATETIME NULL, -- bisa dipulihkan 30 hari
    KEY (keluarga_id, tanggal),
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE,
    FOREIGN KEY (dicatat_oleh) REFERENCES anggota_keluarga (id),
    FOREIGN KEY (dompet_id) REFERENCES dompet (id),
    FOREIGN KEY (dompet_tujuan_id) REFERENCES dompet (id),
    FOREIGN KEY (kategori_id) REFERENCES kategori (id),
    FOREIGN KEY (target_id) REFERENCES target_tabungan (id),
    FOREIGN KEY (tagihan_id) REFERENCES tagihan (id) ON DELETE SET NULL,
    FOREIGN KEY (utang_id) REFERENCES utang (id)
);

-- Dihapus setelah diterima, jadi baris yang ada selalu berarti "belum diterima".
CREATE TABLE IF NOT EXISTS undangan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    email VARCHAR(255) NOT NULL,
    peran VARCHAR(10) NOT NULL,
    kedaluwarsa DATETIME NOT NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifikasi (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    anggota_id BIGINT UNSIGNED NOT NULL,
    kunci VARCHAR(255) NOT NULL, -- penanda unik supaya pesan yang sama tidak terkirim dua kali
    isi VARCHAR(255) NOT NULL,
    dibaca_pada DATETIME NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    UNIQUE KEY (anggota_id, kunci),
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE,
    FOREIGN KEY (anggota_id) REFERENCES anggota_keluarga (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS log_aktivitas (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    keluarga_id BIGINT UNSIGNED NOT NULL,
    anggota_id BIGINT UNSIGNED NOT NULL,
    aksi VARCHAR(255) NOT NULL,
    created_at DATETIME NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (keluarga_id) REFERENCES keluarga (id) ON DELETE CASCADE,
    FOREIGN KEY (anggota_id) REFERENCES anggota_keluarga (id) ON DELETE CASCADE
);
