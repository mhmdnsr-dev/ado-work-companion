import type { TeamFieldValue } from '../types/metadata';

/** Escape a string literal for WIQL single-quoted values. */
export function escapeWiqlString(value: string): string {
  return value.replace(/'/g, "''");
}

/**
 * ADO "Work Items" hub quick views, backed by WIQL macros.
 * `all` applies no view restriction (the Assigned to me view is `all` + `@Me`).
 */
export type WorkItemScope = 'all' | 'following' | 'mentioned' | 'activity';

const SCOPE_CLAUSES: Record<Exclude<WorkItemScope, 'all'>, string> = {
  following: '[System.Id] IN (@Follows)',
  mentioned: '[System.Id] IN (@RecentMentions)',
  activity: '[System.Id] IN (@MyRecentActivity)',
};

/**
 * Every typed word must be in the title, in any order. "Quoted text" must
 * match exactly.
 */
function titleClauses(search: string | undefined): string[] {
  const parts = search?.match(/"[^"]+"|[^\s"]+/g) ?? [];
  return parts.map(
    (part) => `[System.Title] CONTAINS '${escapeWiqlString(part.replace(/^"|"$/g, ''))}'`,
  );
}

/** Builds the WIQL behind the lists: a practical filter, not a free-form editor. */
export function buildWorkItemsListWiql(params: {
  project: string;
  scope?: WorkItemScope;
  workItemType?: string;
  /** Any of these types. */
  workItemTypes?: readonly string[];
  /** open = exclude Closed/Removed; all = no state filter; closed = Closed only */
  stateScope?: 'open' | 'all' | 'closed';
  titleContains?: string;
  /** uniqueName / display name, or `@Me` */
  assignedTo?: string;
  iterationPath?: string;
  /** Exactly these iterations, without what is below them. */
  iterationPaths?: readonly string[];
  areaPaths?: TeamFieldValue[];
}): string {
  const project = escapeWiqlString(params.project.trim());
  const clauses: string[] = [`[System.TeamProject] = '${project}'`];

  if (params.scope && params.scope !== 'all') clauses.push(SCOPE_CLAUSES[params.scope]);

  if (params.workItemType && params.workItemType !== 'all') {
    clauses.push(`[System.WorkItemType] = '${escapeWiqlString(params.workItemType)}'`);
  }

  if (params.workItemTypes?.length) {
    const names = params.workItemTypes.map((name) => `'${escapeWiqlString(name)}'`);
    clauses.push(`[System.WorkItemType] IN (${names.join(', ')})`);
  }

  const stateScope = params.stateScope ?? 'open';
  if (stateScope === 'open') {
    clauses.push(`[System.State] <> 'Closed'`);
    clauses.push(`[System.State] <> 'Removed'`);
    clauses.push(`[System.State] <> 'Done'`);
  } else if (stateScope === 'closed') {
    clauses.push(
      `([System.State] = 'Closed' OR [System.State] = 'Done' OR [System.State] = 'Removed')`,
    );
  }

  clauses.push(...titleClauses(params.titleContains));

  const assignedTo = params.assignedTo?.trim();
  if (assignedTo === '@Me') {
    clauses.push(`[System.AssignedTo] = @Me`);
  } else if (assignedTo === '__unassigned__') {
    clauses.push(`[System.AssignedTo] = ''`);
  } else if (assignedTo) {
    clauses.push(`[System.AssignedTo] = '${escapeWiqlString(assignedTo)}'`);
  }

  const iteration = params.iterationPath?.trim();
  if (iteration) {
    clauses.push(`[System.IterationPath] UNDER '${escapeWiqlString(iteration)}'`);
  }

  if (params.iterationPaths?.length) {
    const parts = params.iterationPaths.map(
      (path) => `[System.IterationPath] = '${escapeWiqlString(path)}'`,
    );
    clauses.push(`(${parts.join(' OR ')})`);
  }

  const areas = params.areaPaths?.filter((area) => area.value?.trim()) ?? [];
  if (areas.length === 1) {
    const area = areas[0]!;
    clauses.push(
      area.includeChildren === false
        ? `[System.AreaPath] = '${escapeWiqlString(area.value)}'`
        : `[System.AreaPath] UNDER '${escapeWiqlString(area.value)}'`,
    );
  } else if (areas.length > 1) {
    const parts = areas.map((area) =>
      area.includeChildren === false
        ? `[System.AreaPath] = '${escapeWiqlString(area.value)}'`
        : `[System.AreaPath] UNDER '${escapeWiqlString(area.value)}'`,
    );
    clauses.push(`(${parts.join(' OR ')})`);
  }

  return [
    'SELECT [System.Id]',
    'FROM WorkItems',
    `WHERE ${clauses.join(' AND ')}`,
    'ORDER BY [System.ChangedDate] DESC',
  ].join(' ');
}

/** Recent work items for the link picker, with optional live id/title search. */
export function buildWorkItemLinkCandidatesWiql(params: {
  project: string;
  search?: string;
}): string {
  const project = escapeWiqlString(params.project.trim());
  const clauses: string[] = [`[System.TeamProject] = '${project}'`];
  const search = params.search?.trim() ?? '';

  if (search) {
    if (/^\d+$/.test(search)) {
      clauses.push(`[System.Id] = ${Number(search)}`);
    } else {
      clauses.push(...titleClauses(search));
    }
  }

  return [
    'SELECT [System.Id]',
    'FROM WorkItems',
    `WHERE ${clauses.join(' AND ')}`,
    'ORDER BY [System.ChangedDate] DESC',
  ].join(' ');
}
