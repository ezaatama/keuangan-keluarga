import { redirect } from 'next/navigation';
import { undang } from '@/aksi/keluarga';
import { Kepala } from '@/components/Bagian';
import { Formulir, Isian, Pilihan, TombolSimpan } from '@/components/Formulir';
import { Halaman } from '@/components/Halaman';
import { PERAN } from '@/lib/konstanta';
import { wajibAnggota, wajibMasuk } from '@/lib/sesi';

export default async function Undang() {
    await wajibAnggota('admin');
    if (!(await wajibMasuk()).email_verified_at) redirect('/verifikasi-email');

    return (
        <Halaman judul="Undang anggota" menu="keluarga">
            <Kepala ikon="keluarga" judul="Undang anggota" ket="Undangan dikirim lewat email dan berlaku 7 hari." />
            <Formulir className="in sec sempit" aksi={undang}>
                <Isian nama="email" label="Email" tipe="email" required autoFocus />
                <Pilihan nama="peran" label="Peran" pilihan={Object.entries(PERAN)} nilai="anggota" />
                <p className="soft">Dengan mengundang anak, kamu menyatakan sebagai orang tua atau walinya dan menyetujui pembuatan akunnya.</p>
                <TombolSimpan batal="/keluarga">Kirim undangan</TombolSimpan>
            </Formulir>
        </Halaman>
    );
}
