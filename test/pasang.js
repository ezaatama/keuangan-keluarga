// Dimuat sebelum setiap file test. Setiap file memakai database sementaranya sendiri, bukan database aslimu.
import { registerHooks } from 'node:module';
import { basename } from 'node:path';

const nama = basename(process.argv[1] ?? '').split('.')[0].replace(/\W/g, '');
Object.assign(process.env, { NODE_ENV: 'test', DB_DATABASE: `keuangan_keluarga_test_${nama}`, APP_SECRET: 'kunci-khusus-test-'.repeat(3), APP_URL: 'http://uji.test', MAIL_HOST: '' });

// Pengganti bagian Next.js supaya server action bisa dipanggil langsung dari test.
const TIRUAN = {
    'next/navigation': "export const redirect = (ke) => { throw { ke }; }; export const notFound = () => redirect('404');",
    'next/cache': 'export const revalidatePath = () => {};',
    'next/headers': `const isi = (globalThis.cookieTest = new Map());
        export const cookies = async () => ({ get: (n) => isi.has(n) ? { value: isi.get(n) } : undefined, set: (n, v) => isi.set(n, v), delete: (n) => isi.delete(n) });
        export const headers = async () => new Map();`,
};
registerHooks({
    resolve(alamat, konteks, lanjut) {
        if (TIRUAN[alamat]) return { url: `tiruan:${alamat}`, shortCircuit: true };
        if (alamat.startsWith('@/')) alamat = new URL(`../${alamat.slice(2)}.js`, import.meta.url).href;

        return lanjut(alamat, konteks);
    },
    load: (url, konteks, lanjut) => url.startsWith('tiruan:') ? { format: 'module', source: TIRUAN[url.slice(7)], shortCircuit: true } : lanjut(url, konteks),
});
