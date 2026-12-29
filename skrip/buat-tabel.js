// Hanya dipakai skrip dan test, tidak oleh website.
import { readFileSync } from 'node:fs';
import { q } from '../lib/db.js';

export async function buatTabel() {
    const sql = readFileSync(new URL('./skema.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '');
    for (const perintah of sql.split(';').filter((s) => s.trim())) await q(perintah);
}
