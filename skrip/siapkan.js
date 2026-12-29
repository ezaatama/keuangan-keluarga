// npm run db:siapkan: membuat database (jika belum ada) beserta semua tabelnya. Data yang sudah ada tidak berubah.
import mysql from 'mysql2/promise';
import { ambilPool } from '../lib/db.js';
import { buatTabel } from './buat-tabel.js';

const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE, DB_SSL } = process.env;
const koneksi = await mysql.createConnection({
    host: DB_HOST, port: Number(DB_PORT || 3306), user: DB_USERNAME, password: DB_PASSWORD, ssl: DB_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
});
await koneksi.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [DB_DATABASE]);
await koneksi.end();

await buatTabel();
console.log(`Tabel di database ${DB_DATABASE} (${DB_HOST}) siap.`);
await ambilPool().end();
