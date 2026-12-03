'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Mentre la IA genera, la pàgina es torna a demanar cada 3 segons.
export function Refresca({ cadaMs = 3000 }: { cadaMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), cadaMs);
    return () => clearInterval(t);
  }, [router, cadaMs]);
  return null;
}
