'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/** One request often leads to the next, so a short pause isn't the end yet. */
const QUIET_MS = 300;
const AT_MOST_MS = 4_000;

/** True once the screen has loaded what it needs. For work that can wait. */
export function useSettled(): boolean {
  const client = useQueryClient();
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (settled) return;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const done = () => setSettled(true);
    const unsubscribe = client.getQueryCache().subscribe(() => {
      if (client.isFetching() > 0) {
        clearTimeout(quiet);
        quiet = undefined;
      } else quiet ??= setTimeout(done, QUIET_MS);
    });
    const latest = setTimeout(done, AT_MOST_MS);
    return () => {
      unsubscribe();
      clearTimeout(quiet);
      clearTimeout(latest);
    };
  }, [client, settled]);

  return settled;
}
