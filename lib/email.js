import nodemailer from 'nodemailer';

/** Alamat website. Netlify mengisi URL sendiri. */
export const alamat = (jalur = '') => (process.env.APP_URL || process.env.URL || 'http://localhost:3000').replace(/\/$/, '') + jalur;

const amankan = (teks) => teks.replace(/[&<>"]/g, (h) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[h]);

/**
 * Mengirim satu email: judul, satu paragraf, satu tombol. Mengembalikan false jika gagal.
 * Tidak pernah melempar kesalahan, supaya pendaftaran tetap jalan saat layanan email terganggu atau kuotanya habis.
 */
export async function kirimEmail({ ke, judul, isi, tombol, url }) {
    if (!process.env.MAIL_HOST) {
        if (process.env.NODE_ENV === 'production') console.error('Email tidak terkirim: MAIL_HOST belum diisi.');
        else if (process.env.NODE_ENV !== 'test') console.log(`\n[email ke ${ke}] ${judul}\n${isi}\n${tombol}: ${url}\n`);

        return process.env.NODE_ENV !== 'production';
    }
    try {
        const pengirim = nodemailer.createTransport({
            host: process.env.MAIL_HOST,
            port: Number(process.env.MAIL_PORT || 587),
            secure: process.env.MAIL_PORT === '465',
            requireTLS: true,
            auth: { user: process.env.MAIL_USERNAME, pass: process.env.MAIL_PASSWORD },
            connectionTimeout: 5000,
            greetingTimeout: 5000,
            socketTimeout: 8000,
        });
        await pengirim.sendMail({
            from: process.env.MAIL_FROM,
            to: ke,
            subject: judul,
            text: `${isi}\n\n${tombol}: ${url}`,
            html: `<div style="font:16px/1.5 sans-serif;color:#1f1a17;max-width:480px">
                <p>${amankan(isi)}</p>
                <p><a href="${amankan(url)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#d4410b;color:#fff;font-weight:600;text-decoration:none">${amankan(tombol)}</a></p>
                <p style="font-size:14px;color:#5c534d">Jika tombol tidak bisa ditekan, buka alamat ini: ${amankan(url)}</p></div>`,
        });

        return true;
    } catch (kesalahan) {
        console.error('Email gagal terkirim:', kesalahan.message);

        return false;
    }
}
