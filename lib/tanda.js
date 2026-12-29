// Tautan email bertanda tangan: tidak bisa ditebak, dan tidak perlu disimpan di database.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export function tandaTangani(...bagian) {
    const kunci = process.env.APP_SECRET ?? '';
    if (kunci.length < 32) throw new Error('APP_SECRET belum diisi atau kurang dari 32 karakter. Lihat .env.example.');

    return createHmac('sha256', kunci).update(JSON.stringify(bagian.map(String))).digest('base64url');
}

export function tandaCocok(ttd, ...bagian) {
    const benar = Buffer.from(tandaTangani(...bagian));
    const diterima = Buffer.from(String(ttd ?? ''));

    return benar.length === diterima.length && timingSafeEqual(benar, diterima);
}

export const sidikJari = (teks) => createHash('sha256').update(teks).digest('hex');
