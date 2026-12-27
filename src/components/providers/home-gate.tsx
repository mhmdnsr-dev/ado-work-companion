'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useConnection } from '@/components/providers';

/**
 * `/` gate after hydration:
 * - configured (org + PAT in session) → `/my-work`
 * - otherwise → `/settings`
 */
export function HomeGate({ fallback }: { fallback: ReactNode }) {
  const router = useRouter();
  const { hydrated, isConfigured } = useConnection();

  useEffect(() => {
    if (!hydrated) return;
    router.replace(isConfigured ? '/my-work' : '/settings');
  }, [hydrated, isConfigured, router]);

  return fallback;
}
