// Dijalankan Netlify setiap hari: pengingat jatuh tempo dan pembersihan data lama.
// shortcut: batas waktunya 30 detik, pakai background function jika keluarganya sudah ribuan.
import { tugasHarian } from '../../lib/notifikasi.js';

export default async () => {
    await tugasHarian();

    return new Response('ok');
};

export const config = { schedule: '0 0 * * *' }; // 00.00 UTC = 07.00 WIB
