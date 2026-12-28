import type { WorkItemStateCategory } from './work-item-hierarchy';

/** What a team's own state is about, where its name says so. */
export type StateKind =
  | 'analysis'
  | 'design'
  | 'ready'
  | 'test'
  | 'review'
  | 'acceptance'
  | 'waiting'
  | 'hold'
  | 'blocked'
  | 'deployed'
  | 'carried'
  | 'resolved';

/** The first match wins, so "Ready for UAT" is about UAT and "Ready for test" about testing. */
const KINDS: [StateKind, RegExp][] = [
  ['blocked', /\b(blocked|impeded)\b/],
  ['hold', /\b(on[ -]?hold|paused|suspended|deferred)\b/],
  ['carried', /\b(carried|carry|postponed|moved)\b/],
  ['waiting', /\b(pending|waiting|awaiting)\b/],
  ['acceptance', /\b(uat|acceptance)\b/],
  ['test', /\b(test|tests|testing|tested|qa|qc)\b/],
  ['review', /\b(review|reviewing|in pr|pull request)\b/],
  ['deployed', /\b(deployed|deploying|deployment|released|live|staging|production)\b/],
  ['design', /\b(design|designing|ui|ux)\b/],
  ['analysis', /\b(analysis|analysing|analyzing|refinement|research|investigating)\b/],
  ['ready', /\bready\b/],
  ['resolved', /\bresolved\b/],
];

/**
 * Teams name their own states, often a dozen in one category. Null when the name
 * says nothing more than its category does, and for finished work, which always
 * looks finished.
 */
export function stateKind(
  state: string,
  category: WorkItemStateCategory,
): StateKind | null {
  if (category === 'completed' || category === 'removed') return null;
  const name = state.trim().toLowerCase();
  return KINDS.find(([, words]) => words.test(name))?.[0] ?? null;
}
