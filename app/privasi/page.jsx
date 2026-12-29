import { Kepala } from '@/components/Bagian';
import { Halaman } from '@/components/Halaman';

// Draf. Harus ditinjau ahli hukum sebelum pendaftaran umum dibuka (lihat spesifikasi).
export default function Privasi() {
    return (
        <Halaman judul="Kebijakan privasi">
            <Kepala judul="Kebijakan privasi" ket="Draf. Belum ditinjau ahli hukum, dan kontak pengelola belum dicantumkan." />
            <div className="in sec teks">
                <h2>Data yang disimpan</h2>
                <p>Nama, email, kata sandi dalam bentuk terenkripsi satu arah, serta catatan keuangan yang kamu dan keluargamu masukkan. Kami tidak terhubung ke bank dan tidak meminta PIN atau nomor kartu.</p>
                <h2>Siapa yang bisa melihat</h2>
                <p>Hanya anggota keluargamu, sesuai perannya. Anak hanya melihat catatannya sendiri dan dompet yang dibagikan kepadanya. Fitur untuk pengelola sistem hanya menonaktifkan akun, bukan membuka catatan keuangan.</p>
                <h2>Untuk apa dipakai</h2>
                <p>Untuk menampilkan catatan keuangan keluarga serta mengirim pengingat dan email akun. Data tidak dijual dan tidak dipakai untuk iklan.</p>
                <h2>Layanan yang kami pakai</h2>
                <p>Website dijalankan di Netlify. Catatan disimpan di layanan database, dan email dikirim lewat layanan email. Ketiganya memproses data hanya supaya website ini berjalan.</p>
                <h2>Akun anak</h2>
                <p>Akun anak dibuat lewat undangan admin keluarga, yang menyatakan sebagai orang tua atau wali.</p>
                <h2>Hak kamu</h2>
                <p>Kamu bisa mengunduh data dan menghapus akun kapan saja di halaman Akun. Transaksi yang dihapus hilang permanen setelah 30 hari.</p>
            </div>
        </Halaman>
    );
}
