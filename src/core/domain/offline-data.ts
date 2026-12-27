/** What may stay on the device to read without a connection, and for how long. */

const DAY_MS = 24 * 60 * 60_000;

/** Work text shouldn't stay on a device nobody opens the app on. */
export const OFFLINE_DAYS = 14;

/** One saved answer from Azure DevOps, under the key the app asks for it with. */
export interface OfflineEntry {
  hash: string;
  key: readonly unknown[];
  organization: string;
  data: unknown;
  updatedAt: number;
}

const LIST_VIEWS = new Set(['my-work', 'inbox', 'timesheet', 'stories', 'linked']);
const PROJECT_FACTS = new Set([
  'states',
  'types',
  'teams',
  'members',
  'iterations',
  'team-settings',
]);

/**
 * My work, the sprint, the Inbox and opened tasks. Searches, saved queries,
 * reports and files are left out: they grow without end, or need fresh data.
 */
export function isKeptOffline(key: readonly unknown[]): boolean {
  const [root, area, part] = key;
  if (root !== 'ado') return false;
  if (area === 'follows' || area === 'dashboard' || area === 'changes') return true;
  if (area === 'project-facts') return PROJECT_FACTS.has(String(part));
  if (area !== 'work-items') return false;
  if (part === 'detail' || part === 'comments') return true;
  if (part !== 'list') return false;
  const filters = key[5] as { view?: string } | undefined;
  return LIST_VIEWS.has(filters?.view ?? '');
}

/** Still mine to show: this organization's, and not too old. */
export function isUsableOffline(
  entry: Pick<OfflineEntry, 'organization' | 'updatedAt'>,
  organization: string,
  now: number,
): boolean {
  return (
    entry.organization === organization && now - entry.updatedAt < OFFLINE_DAYS * DAY_MS
  );
}
