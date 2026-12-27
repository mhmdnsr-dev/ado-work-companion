'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { afterClosing, mustWait, startBackStack } from '@/lib/back-stack';

/** Keeps Back and what is open in step, and makes links wait for a closing sheet. */
export function BackStack() {
  const router = useRouter();
  useEffect(() => startBackStack(), []);
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
      if (event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest('a');
      if (!link?.href || link.target === '_blank' || link.hasAttribute('download'))
        return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.hash || !mustWait()) return;
      // `Link` leaves it to us, and still runs its own `onClick`.
      event.preventDefault();
      afterClosing(() => router.push(url.pathname + url.search));
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);
  return null;
}
