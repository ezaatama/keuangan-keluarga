import Link from 'next/link';
import { batalkanUndangan } from '@/aksi/keluarga';
import { Avatar, Kepala } from '@/components/Bagian';
import { Hapus } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { Ikon } from '@/components/Ikon';
import { daftarAnggota, dompetTersedia } from '@/lib/data';
import { q, sekarang } from '@/lib/db';
import { alamat } from '@/lib/email';
import { tautanUndangan } from '@/lib/keluarga';
import { JENIS_DOMPET, PERAN } from '@/lib/konstanta';
import { wajibAnggota } from '@/lib/sesi';
import { rupiah } from '@/lib/tampilan';
import { teksTanggal, teksWaktu } from '@/lib/tanggal';

export default async function Keluarga() {
    const anggota = await wajibAnggota();
    const admin = anggota.peran === 'admin';
    const [orang, dompet] = await Promise.all([daftarAnggota(anggota.keluarga_id), dompetTersedia(anggota)]);

    return (
        <Halaman judul="Keluarga" menu="keluarga">
            <Kepala ikon="keluarga" judul={anggota.nama_keluarga} ket={`${orang.length} anggota, ${dompet.length} dompet.`}>
                {admin && <Link className="btn" href="/keluarga/undang">Undang anggota</Link>}
            </Kepala>
            <div className="in sec two">
                <section>
                    <h2>Anggota</h2>
                    {orang.map((a) => (
                        <div key={a.id} className="li row sp">
                            <div className="baris-ikon tengah">
                                <Avatar id={a.id} nama={a.nama} />
                                <div><h3>{a.nama}</h3>{anggota.peran !== 'anak' && <span className="soft">{PERAN[a.peran]}</span>}</div>
                            </div>
                            {admin && <Link className="txt" href={`/keluarga/anggota/${a.id}`}>Ubah</Link>}
                        </div>
                    ))}
                </section>
                <section>
                    <div className="row sp"><h2>Dompet</h2>{admin && <Link className="alt" href="/dompet/create">Tambah dompet</Link>}</div>
                    {dompet.map((d) => (
                        <div key={d.id} className="li row sp">
                            <div className="baris-ikon tengah">
                                <Ikon nama={d.jenis} warna={0} />
                                <div><h3>{d.nama}</h3><span className="soft">{JENIS_DOMPET[d.jenis]}</span></div>
                            </div>
                            <div className="row"><b className="num">{rupiah(d.saldo)}</b>{admin && <Link className="txt" href={`/dompet/${d.id}/edit`}>Ubah</Link>}</div>
                        </div>
                    ))}
                    {dompet.length === 0 && <p className="empty">Belum ada dompet untukmu. Minta admin keluarga membagikan satu.</p>}
                </section>
                {admin && <><Undangan keluargaId={anggota.keluarga_id} /><Aktivitas keluargaId={anggota.keluarga_id} /></>}
            </div>
        </Halaman>
    );
}

async function Undangan({ keluargaId }) {
    const undangan = await q('SELECT * FROM undangan WHERE keluarga_id = ? ORDER BY id DESC', [keluargaId]);

    return (
        <section>
            <h2>Undangan menunggu</h2>
            {undangan.map((u) => {
                const kedaluwarsa = u.kedaluwarsa <= sekarang();

                return (
                    <div key={u.id} className="li">
                        <div className="row sp">
                            <div>
                                <h3>{u.email}</h3>
                                <span className="soft">{PERAN[u.peran]}, {kedaluwarsa ? 'sudah kedaluwarsa' : `berlaku sampai ${teksTanggal(u.kedaluwarsa)}`}</span>
                            </div>
                            <Hapus aksi={batalkanUndangan.bind(null, u.id)} tanya="Batalkan undangan ini?">Batalkan</Hapus>
                        </div>
                        {!kedaluwarsa && (
                            <label className="isian"><span className="soft">Tautan, bisa disalin dan dikirim sendiri</span><input className="f" readOnly value={alamat(tautanUndangan(u))} /></label>
                        )}
                    </div>
                );
            })}
            {undangan.length === 0 && <p className="empty">Tidak ada undangan. Tekan Undang anggota untuk mengajak keluargamu.</p>}
        </section>
    );
}

async function Aktivitas({ keluargaId }) {
    const log = await q(
        `SELECT l.id, l.aksi, l.created_at, COALESCE(p.nama, 'Mantan anggota') AS nama FROM log_aktivitas l
         JOIN anggota_keluarga a ON a.id = l.anggota_id LEFT JOIN pengguna p ON p.id = a.pengguna_id
         WHERE l.keluarga_id = ? ORDER BY l.id DESC LIMIT 10`,
        [keluargaId],
    );

    return (
        <section>
            <h2>Aktivitas terakhir</h2>
            {log.map((l) => <div key={l.id} className="li"><p>{l.aksi}</p><span className="soft">{l.nama}, {teksWaktu(l.created_at)}</span></div>)}
            {log.length === 0 && <p className="empty">Belum ada aktivitas.</p>}
        </section>
    );
}
