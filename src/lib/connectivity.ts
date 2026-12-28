import { onlineManager, type QueryClient } from '@tanstack/react-query';

import { AdoClientError } from '@core/types';

/**
 * Whether the app can reach its own server. The browser only knows about the
 * network cable or Wi-Fi, so a failed request is checked with a small one.
 * TanStack Query's `onlineManager` holds the answer: it pauses and resumes loading.
 */

export const OFFLINE_MESSAGE = 'You’re offline. Connect to the internet, then try again.';

const CHECK_TIMEOUT_MS = 5_000;
const CHECK_AGAIN_MS = 15_000;

let checking: Promise<boolean> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Asks the server. Any answer, even an error, means there is a connection. */
export function checkConnection(): Promise<boolean> {
  checking ??= ask().finally(() => {
    checking = null;
  });
  return checking;
}

async function ask(): Promise<boolean> {
  let online = false;
  if (navigator.onLine) {
    try {
      await fetch('/api/config', {
        cache: 'no-store',
        signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
      });
      online = true;
    } catch {
      // No answer.
    }
  }
  clearTimeout(timer);
  // The browser says nothing when only the server was out of reach.
  if (!online) timer = setTimeout(() => void checkConnection(), CHECK_AGAIN_MS);
  onlineManager.setOnline(online);
  return online;
}

/** Follows the connection from now on. Call it before anything loads. */
export function watchConnection(): void {
  onlineManager.setEventListener((setOnline) => {
    const check = () => void checkConnection();
    const back = async () => {
      const asked = checking;
      // A check from before the connection came back can still fail.
      if (!(await checkConnection()) && asked) await checkConnection();
    };
    const online = () => void back();
    const lost = () => {
      setOnline(false);
      check();
    };
    const visible = () => {
      if (document.visibilityState === 'visible' && !onlineManager.isOnline()) check();
    };
    window.addEventListener('online', online);
    window.addEventListener('offline', lost);
    document.addEventListener('visibilitychange', visible);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', lost);
      document.removeEventListener('visibilitychange', visible);
    };
  });
  if (!navigator.onLine) onlineManager.setOnline(false);
}

/**
 * Loading waits while there is no connection. With nothing saved to show, that
 * would be a spinner without end, or an empty list that isn't true, so it fails
 * instead and says why. What is on screen loads by itself when the connection returns.
 */
export function failWithoutConnection(client: QueryClient): void {
  client.getQueryCache().subscribe(({ type, query }) => {
    const stuck = () =>
      query.state.fetchStatus === 'paused' && query.state.data === undefined;
    if (type !== 'updated' || !stuck()) return;
    // The query is still being set up when it says it is paused.
    setTimeout(async () => {
      if (!stuck() || onlineManager.isOnline()) return;
      await query.cancel();
      query.setState({
        status: 'error',
        fetchStatus: 'idle',
        error: new AdoClientError({ message: OFFLINE_MESSAGE, kind: 'network' }),
      });
    });
  });
}
