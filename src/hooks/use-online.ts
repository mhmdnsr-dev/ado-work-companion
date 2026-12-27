'use client';

import { useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

/** False while the app can't reach its server. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}
