'use client';

import { useLinkStatus } from 'next/link';

/** Ditaruh di dalam <Link> menu: memberi tanda selama halaman berikutnya dimuat. */
export function TandaMemuat() {
    const { pending } = useLinkStatus();

    return pending ? <span className="memuat" role="status"><span className="sr">Memuat</span></span> : null;
}
