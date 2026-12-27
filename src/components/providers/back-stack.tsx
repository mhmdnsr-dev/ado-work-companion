'use client';

import { Suspense, useEffect, useEffectEvent, useLayoutEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import { useGoTo } from '@/hooks/use-go-to';
import { markPage, startBackStack } from '@/lib/back-stack';

/** Keeps Back in step with what is open and where the person is. See `DESIGN.md`. */
export function BackStack() {
  const goTo = useGoTo();
  const follow = useEffectEvent(goTo);
  useEffect(() => startBackStack(), []);
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
      if (event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest('a');
      if (!link?.href || link.target === '_blank' || link.hasAttribute('download'))
        return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.hash) return;
      // `Link` leaves it to us, and still runs its own `onClick`.
      event.preventDefault();
      follow(url.pathname + url.search);
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return (
    <Suspense>
      <PageMarks />
    </Suspense>
  );
}

function PageMarks() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  // Before anything on the new page can add a step of its own.
  useLayoutEffect(() => markPage(pathname), [pathname, search]);
  return null;
}
