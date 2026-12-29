import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { garisHalus, ikonUntuk, rupiah, rupiahPendek } from '../lib/tampilan.js';
import { teksSisaWaktu } from '../lib/tanggal.js';

test('sisa waktu dalam hari, bulan, dan tahun', () => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-15T20:00:00+07:00') });
    for (const [tanggal, teks] of Object.entries({
        '2026-01-15': 'Jatuh tempo hari ini', '2026-01-16': 'Besok', '2026-01-22': '7 hari lagi', '2026-07-15': '6 bulan lagi',
        '2026-03-20': '2 bulan 5 hari lagi', '2028-04-20': '2 tahun 3 bulan lagi', '2026-01-13': 'Terlambat 2 hari', '2025-12-10': 'Terlambat 1 bulan 5 hari',
    })) assert.equal(teksSisaWaktu(tanggal), teks);
    mock.timers.reset();
});

test('garis grafik melewati titik dan mendatar di puncak', () => {
    assert.equal(garisHalus([[0, 100], [30, 40], [60, 70]]), 'M0 100C10.0 100.0 20.0 40.0 30.0 40.0C40.0 40.0 50.0 70.0 60.0 70.0');
});

test('ikon mengikuti kata di nama', () => {
    for (const [nama, ikon] of [['Listrik, air, internet', 'listrik'], ['Sepeda Dita', 'sepeda'], ['Pemasukan lain', 'gaji'], ['Airin', 'lain'], ['Lain-lain', 'lain']]) {
        assert.equal(ikonUntuk(nama)[0], ikon);
    }
});

test('format rupiah', () => {
    assert.deepEqual([0, 1500, -2000000].map(rupiah), ['Rp0', 'Rp1.500', '−Rp2.000.000']);
    assert.deepEqual([0, 1500, 27685000, -2000000, 1e9].map(rupiahPendek), ['Rp0', 'Rp1,5 rb', 'Rp27,7 jt', '−Rp2 jt', 'Rp1 M']);
});
