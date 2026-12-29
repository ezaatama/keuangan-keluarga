import { Overpass } from 'next/font/google';
import './app.css';

const huruf = Overpass({ subsets: ['latin'], weight: ['400', '600', '800'], display: 'swap' });

export const metadata = { icons: { icon: '/img/favicon.svg' }, description: 'Satu buku keuangan untuk seluruh keluarga.' };

export default function Layout({ children }) {
    return <html lang="id" className={huruf.className}><body>{children}</body></html>;
}
