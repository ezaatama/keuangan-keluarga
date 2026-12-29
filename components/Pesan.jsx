'use client';

import { useEffect } from 'react';
import { pulihkanTransaksi } from '@/aksi/transaksi';
import { Formulir, Tombol } from './Formulir';

/** Pesan berhasil dari beriPesan(). Cookie-nya dihapus setelah tampil, jadi hanya muncul sekali. */
export function Pesan({ teks, urungkan }) {
    useEffect(() => {
        document.cookie = 'pesan=; path=/; max-age=0';
    }, [teks, urungkan]);

    return (
        <div className="pesan" role="status">
            <span>{teks}</span>
            {urungkan && <Formulir aksi={pulihkanTransaksi.bind(null, urungkan)}><Tombol kelas="txt">Urungkan</Tombol></Formulir>}
        </div>
    );
}
