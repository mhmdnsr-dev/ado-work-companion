'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useConnection } from '@/components/providers';

/**
 * Sends someone who is set up from `/` to My Work. Until then the page shows
 * what `returning:` chose, and this corrects it when the device was reset.
 */
export function HomeGate() {
  const router = useRouter();
  const { hydrated, isConfigured } = useConnection();

  useEffect(() => {
    if (!hydrated) return;
    if (isConfigured) {
      document.documentElement.dataset.returning = '';
      router.replace('/my-work');
    } else delete document.documentElement.dataset.returning;
  }, [hydrated, isConfigured, router]);

  return null;
}
