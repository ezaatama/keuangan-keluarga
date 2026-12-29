import { tandaiDibaca } from '@/aksi/keluarga';
import { Kepala, Kosong, PindahHalaman } from '@/components/Bagian';
import { Formulir, Tombol } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { Ikon } from '@/components/Ikon';
import { nomorHalaman, PER_HALAMAN } from '@/lib/data';
import { q, satu } from '@/lib/db';
import { wajibAnggota } from '@/lib/sesi';
import { teksWaktu } from '@/lib/tanggal';

export default async function Notifikasi({ searchParams }) {
    const anggota = await wajibAnggota();
    const halaman = nomorHalaman((await searchParams).halaman);
    const [isi, { total, belum }] = await Promise.all([
        q('SELECT * FROM notifikasi WHERE anggota_id = ? ORDER BY id DESC LIMIT ? OFFSET ?', [anggota.id, PER_HALAMAN, (halaman - 1) * PER_HALAMAN]),
        satu('SELECT COUNT(*) AS total, SUM(dibaca_pada IS NULL) AS belum FROM notifikasi WHERE anggota_id = ?', [anggota.id]),
    ]);

    return (
        <Halaman judul="Notifikasi" menu="notifikasi">
            <Kepala ikon="notifikasi" judul="Notifikasi" ket="Peringatan anggaran dan pengingat jatuh tempo.">
                {belum > 0 && <Formulir aksi={tandaiDibaca}><Tombol kelas="alt">Tandai semua dibaca</Tombol></Formulir>}
            </Kepala>
            <div className="in sec">
                <h2 className="sr">Daftar notifikasi</h2>
                {isi.map((n) => (
                    <div key={n.id} className="li baris-ikon">
                        <Ikon nama={n.dibaca_pada ? 'notifikasi' : 'peringatan'} warna={n.dibaca_pada ? 0 : 1} />
                        <div>
                            {n.dibaca_pada ? <p>{n.isi}</p> : <h3>{n.isi}</h3>}
                            <span className="soft">{teksWaktu(n.created_at)}{n.dibaca_pada ? '' : ', belum dibaca'}</span>
                        </div>
                    </div>
                ))}
                {isi.length === 0 && <Kosong>Belum ada notifikasi. Atur batas di menu Anggaran atau tambah tagihan supaya kamu diingatkan.</Kosong>}
                <PindahHalaman halaman={halaman} total={total} perHalaman={PER_HALAMAN} alamat={(n) => `/notifikasi?halaman=${n}`} />
            </div>
        </Halaman>
    );
}
