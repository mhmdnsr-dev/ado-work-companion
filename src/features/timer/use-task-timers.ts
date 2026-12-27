'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';

import { STORAGE_KEYS } from '@core/constants';
import {
  findTimer,
  formatElapsed,
  parseTimers,
  removeTimer,
  restoreTimer,
  startTimer,
  stopTimers,
  timerElapsed,
  type TaskTimer,
} from '@core/domain';
import { useConnection } from '@/components/providers';

const CHANGED = 'ado:timers';

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.TIMERS);
  } catch {
    return null;
  }
}

/** Always from what is stored now, so another tab's change isn't lost. */
function update(change: (timers: TaskTimer[]) => TaskTimer[]): boolean {
  try {
    const next = change(parseTimers(readRaw()));
    if (next.length > 0)
      window.localStorage.setItem(STORAGE_KEYS.TIMERS, JSON.stringify(next));
    else window.localStorage.removeItem(STORAGE_KEYS.TIMERS);
  } catch {
    toast.error('Could not save the timer on this device.');
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

/**
 * Timers on this project's tasks, kept on this device. Only the task's number
 * and the times are stored, never its text.
 */
export function useTaskTimers() {
  const { settings } = useConnection();
  const { organization } = settings;
  const project = settings.project?.trim() ?? '';
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const timers = useMemo(
    () =>
      parseTimers(raw).filter(
        (timer) => timer.organization === organization && timer.project === project,
      ),
    [raw, organization, project],
  );
  const keyOf = (itemId: number) => ({ organization, project, itemId });

  return {
    /** The one that runs comes first. */
    timers,
    timerOf: (itemId: number) => findTimer(timers, keyOf(itemId)),
    start(itemId: number) {
      const now = Date.now();
      const other = parseTimers(readRaw()).find(
        (timer) => timer.startedAt !== null && timer.itemId !== itemId,
      );
      if (!update((all) => startTimer(all, keyOf(itemId), now))) return;
      toast.success(`Timer started on #${itemId}`, {
        description: other
          ? `#${other.itemId} stopped at ${formatElapsed(timerElapsed(other, now))}.`
          : undefined,
      });
    },
    /** Whether there is time to log. Less than a minute isn't kept. */
    stop(itemId: number): boolean {
      if (!update((all) => stopTimers(all, Date.now()))) return false;
      if (findTimer(parseTimers(readRaw()), keyOf(itemId))) return true;
      toast('Timer removed', { description: 'It ran for less than a minute.' });
      return false;
    },
    remove: (itemId: number) => update((all) => removeTimer(all, keyOf(itemId))),
    /** Takes out a stopped one, because its hours are logged. A running one stays. */
    takeStopped(itemId: number): TaskTimer | null {
      const timer = findTimer(parseTimers(readRaw()), keyOf(itemId));
      if (!timer || timer.startedAt !== null) return null;
      update((all) => removeTimer(all, timer));
      return timer;
    },
    restore: (timer: TaskTimer) => void update((all) => restoreTimer(all, timer)),
  };
}

/** Time on a timer, kept up to date while it runs. */
export function useElapsed(timer: TaskTimer | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const startedAt = timer?.startedAt ?? null;
  useEffect(() => {
    if (startedAt === null) return;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 5_000);
    // Phones pause it in the background.
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [startedAt]);
  return timer ? timerElapsed(timer, now) : 0;
}
