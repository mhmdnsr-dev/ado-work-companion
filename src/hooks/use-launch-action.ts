'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

/** What the app icon's shortcuts can open. Links are in `public/manifest.json`. */
export type LaunchAction = 'log-time' | 'new-task';

/**
 * The sheet a shortcut asked for (`/my-work?open=log-time`), read once. The
 * link is then cleaned, so refreshing or going back doesn't open it again.
 */
export function useLaunchAction(): LaunchAction | null {
  const param = useSearchParams().get('open');
  const [action] = useState<LaunchAction | null>(() =>
    param === 'log-time' || param === 'new-task' ? param : null,
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('open')) return;
    url.searchParams.delete('open');
    window.history.replaceState(null, '', url);
  }, []);

  return action;
}
