/** Time spent on one task. At most one runs; the others wait to be logged. */
export interface TaskTimer {
  organization: string;
  project: string;
  itemId: number;
  /** When it was started, in milliseconds. Null while stopped. */
  startedAt: number | null;
  /** Milliseconds from before the last stop. */
  banked: number;
}

export type TimerKey = Pick<TaskTimer, 'organization' | 'project' | 'itemId'>;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Longer than anyone works in one go, so it was probably forgotten. */
export const FORGOTTEN_HOURS = 10;

const same = (a: TimerKey, b: TimerKey) =>
  a.itemId === b.itemId && a.organization === b.organization && a.project === b.project;

export function parseTimers(raw: string | null): TaskTimer[] {
  try {
    const stored: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(stored)) return [];
    return (stored as (Partial<TaskTimer> | null)[]).filter(
      (timer): timer is TaskTimer =>
        typeof timer?.organization === 'string' &&
        typeof timer.project === 'string' &&
        Number.isInteger(timer.itemId) &&
        Number.isFinite(timer.banked) &&
        (timer.startedAt === null || Number.isFinite(timer.startedAt)),
    );
  } catch {
    return [];
  }
}

/** Never negative: the device's clock can be set back. */
export function timerElapsed({ startedAt, banked }: TaskTimer, now: number): number {
  return banked + (startedAt === null ? 0 : Math.max(0, now - startedAt));
}

export function findTimer(
  timers: readonly TaskTimer[],
  key: TimerKey,
): TaskTimer | undefined {
  return timers.find((timer) => same(timer, key));
}

/** Stops whatever runs. Less than a minute was a stray tap, so nothing is kept. */
export function stopTimers(timers: readonly TaskTimer[], now: number): TaskTimer[] {
  return timers
    .map((timer) =>
      timer.startedAt === null
        ? timer
        : { ...timer, startedAt: null, banked: timerElapsed(timer, now) },
    )
    .filter(({ banked }) => banked >= MINUTE);
}

/** Starts or continues one. Any other that runs is stopped and keeps its time. */
export function startTimer(
  timers: readonly TaskTimer[],
  { organization, project, itemId }: TimerKey,
  now: number,
): TaskTimer[] {
  const key = { organization, project, itemId };
  const mine = findTimer(timers, key);
  if (mine && mine.startedAt !== null) return [...timers];
  return [
    { ...key, startedAt: now, banked: mine?.banked ?? 0 },
    ...removeTimer(stopTimers(timers, now), key),
  ];
}

export function removeTimer(timers: readonly TaskTimer[], key: TimerKey): TaskTimer[] {
  return timers.filter((timer) => !same(timer, key));
}

/** Puts back a stopped one, for Undo. Time spent since is added to it. */
export function restoreTimer(
  timers: readonly TaskTimer[],
  stopped: TaskTimer,
): TaskTimer[] {
  if (!findTimer(timers, stopped)) return [...timers, stopped];
  return timers.map((timer) =>
    same(timer, stopped) ? { ...timer, banked: timer.banked + stopped.banked } : timer,
  );
}

/** The hours to log, to the nearest quarter. Null when it was probably forgotten. */
export function timerHours(elapsed: number): number | null {
  const hours = elapsed / HOUR;
  return hours > FORGOTTEN_HOURS ? null : Math.max(0.25, Math.round(hours * 4) / 4);
}

/** "47 min", "1 h 5 min". */
export function formatElapsed(elapsed: number): string {
  const minutes = Math.floor(elapsed / MINUTE);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
