'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { currentEntry } from '@/lib/back-stack';

/** What a link can open: the app icon's shortcuts (`public/manifest.json`), and days off. */
export type LaunchAction = 'log-time' | 'new-task' | 'days-off';

/**
 * What the link asked for (`/my-work?open=log-time`), read once. The
 * link is then cleaned, so refreshing or going back doesn't open it again.
 */
export function useLaunchAction(): LaunchAction | null {
  const param = useSearchParams().get('open');
  const [action] = useState<LaunchAction | null>(() =>
    param === 'log-time' || param === 'new-task' || param === 'days-off' ? param : null,
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('open')) return;
    url.searchParams.delete('open');
    window.history.replaceState(currentEntry(), '', url);
  }, []);

  return action;
}
