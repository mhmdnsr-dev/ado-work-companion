import type { IdentityRef, WorkItem } from '../types/work-items';

export function fieldValue(item: WorkItem, referenceName: string): unknown {
  return item.fields?.[referenceName];
}

export function fieldString(item: WorkItem, referenceName: string): string {
  const value = fieldValue(item, referenceName);
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object' && value !== null && 'displayName' in value) {
    const identity = value as IdentityRef;
    return identity.displayName?.trim() || identity.uniqueName?.trim() || '';
  }
  return '';
}

export function fieldNumber(item: WorkItem, referenceName: string): number | null {
  const value = fieldValue(item, referenceName);
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Hours left, or null when nobody planned any. Azure DevOps empties Remaining
 * Work when an item is closed, and leaves it empty if it's opened again. With
 * hours logged, empty therefore means none left.
 */
export function remainingHours(item: WorkItem): number | null {
  const left = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  if (left != null) return left;
  const done = fieldNumber(item, 'Microsoft.VSTS.Scheduling.CompletedWork') ?? 0;
  return done > 0 ? 0 : null;
}

export function identityDisplayName(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'displayName' in value) {
    const identity = value as IdentityRef;
    return identity.displayName?.trim() || identity.uniqueName?.trim() || '';
  }
  return '';
}

/** "Alex Doe" → "AD", for avatars. Empty when there is no name. */
export function nameInitials(name: string): string {
  // Company directories add suffixes such as "Alex Doe (Contoso)".
  const words = name
    .replace(/\(.*?\)/g, ' ')
    .split(/[\s.,_-]+/)
    .filter(Boolean);
  const picked = words.length > 1 ? [words[0]!, words[words.length - 1]!] : words;
  return picked.map((word) => [...word][0]!.toUpperCase()).join('');
}

export function identityUniqueName(identity: IdentityRef | undefined): string {
  if (!identity) return '';
  return identity.uniqueName?.trim() || identity.displayName?.trim() || identity.id || '';
}

/**
 * Builds HTML mention markup recognized by Azure DevOps comments.
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/comments/add
 */
export function buildIdentityMentionHtml(identity: IdentityRef): string {
  const id = identity.id?.trim();
  const name = identity.displayName?.trim() || identity.uniqueName?.trim() || 'user';
  if (!id) return `@${name}`;
  return `<a href="#" data-vss-mention="version:2.0,${id}">@${name}</a>`;
}
