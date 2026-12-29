// npm run akun -- email@contoh.com nonaktif   (atau: aktif)
import { ambilPool, q, satu, sekarang, ubah } from '../lib/db.js';

const [email = '', status] = process.argv.slice(2);
const pengguna = await satu('SELECT id FROM pengguna WHERE email = ?', [email.toLowerCase()]);
if (!pengguna || !['aktif', 'nonaktif'].includes(status)) {
    console.error('Email tidak ditemukan, atau statusnya bukan aktif / nonaktif.');
    process.exitCode = 1;
} else {
    await ubah('pengguna', pengguna.id, { dinonaktifkan_pada: status === 'nonaktif' ? sekarang() : null });
    if (status === 'nonaktif') await q('DELETE FROM sesi WHERE pengguna_id = ?', [pengguna.id]); // langsung keluar dari semua perangkat
    console.log(`Akun ${email} sekarang ${status}.`);
}
await ambilPool().end();
