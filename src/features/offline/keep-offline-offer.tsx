'use client';

import { useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { OFFLINE_DAYS } from '@core/domain';
import { Button } from '@/components/ui/button';
import { setKeepOffline, useKeepOffline } from '@/hooks';

const CHANGED = 'ado:offline-offer';

function read(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.OFFLINE_OFFER) ?? '';
  } catch {
    return '';
  }
}

function write(value: 'ask' | 'answered') {
  try {
    window.localStorage.setItem(STORAGE_KEYS.OFFLINE_OFFER, value);
  } catch {
    // Without storage there is nothing to offer.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** From now on the offer makes sense: this person does lose the connection. */
export function rememberLostConnection() {
  if (!read()) write('ask');
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** Asked once, on My Work, after the connection was lost. Settings always has it. */
export function KeepOfflineOffer() {
  const keep = useKeepOffline();
  const offer = useSyncExternalStore(subscribe, read, () => '');
  if (keep || offer !== 'ask') return null;
  return (
    <section
      aria-labelledby="keep-offline-offer"
      className="space-y-3 rounded-xl bg-card p-4"
    >
      <div className="space-y-1">
        <h2 id="keep-offline-offer" className="text-item">
          Work without a connection?
        </h2>
        <p className="text-meta text-muted-foreground">
          Read your tasks, log time, change states and comment. It is sent when you’re
          back. Your work stays on this device for up to {OFFLINE_DAYS} days, so check
          that your company allows it.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          className="h-11"
          onClick={() => {
            write('answered');
            setKeepOffline(true);
          }}
        >
          Keep my work
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-11"
          onClick={() => write('answered')}
        >
          No, thanks
        </Button>
      </div>
    </section>
  );
}
