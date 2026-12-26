import type { JsonPatchOperation, WorkItemRelation } from '../types/work-items';

/** Canonical ADO work item URL used in relation patches. */
export function buildWorkItemRelationUrl(organization: string, id: number): string {
  const org = organization.trim();
  return `https://dev.azure.com/${encodeURIComponent(org)}/_apis/wit/workItems/${id}`;
}

/** Work-item-to-work-item link types from Azure (excludes attachments/hyperlinks). */
export function workItemLinkTypes(
  types: Array<{
    referenceName: string;
    name: string;
    attributes?: { usage?: string; enabled?: boolean };
  }>,
): Array<{ referenceName: string; name: string }> {
  return types
    .filter(
      (type) =>
        type.attributes?.usage === 'workItemLink' && type.attributes.enabled !== false,
    )
    .map((type) => ({
      referenceName: type.referenceName,
      name: type.name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** JSON Patch ops that add one or more work item links. */
export function buildWorkItemLinkPatches(params: {
  organization: string;
  linkType: string;
  targetIds: number[];
}): JsonPatchOperation[] {
  const linkType = params.linkType.trim();
  if (!linkType) return [];

  const ids = [
    ...new Set(params.targetIds.filter((id) => Number.isInteger(id) && id > 0)),
  ];
  return ids.map((id) => ({
    op: 'add' as const,
    path: '/relations/-',
    value: {
      rel: linkType,
      url: buildWorkItemRelationUrl(params.organization, id),
    },
  }));
}

const NON_WORK_ITEM_LINK_RELS = new Set(['AttachedFile', 'Hyperlink', 'ArtifactLink']);

/** Parse a work item id from an ADO relation URL. */
export function parseWorkItemIdFromRelationUrl(url?: string): number | null {
  if (!url) return null;
  const match = url.match(/\/workItems\/(\d+)(?:\?|$)/i);
  if (!match?.[1]) return null;
  const id = Number(match[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function isWorkItemLinkRelation(rel?: string): boolean {
  if (!rel) return false;
  return !NON_WORK_ITEM_LINK_RELS.has(rel);
}

export interface ExistingWorkItemLinkGroup {
  linkType: string;
  targetIds: number[];
  /** Indexes into the original relations array (same order as targetIds). */
  relationIndexes: number[];
}

/**
 * Picks the most common work-item link type on the item and returns its targets.
 * Used to prefill the single link-type + multi work-item editor.
 */
export function extractExistingWorkItemLinkGroup(
  relations: WorkItemRelation[] | undefined,
): ExistingWorkItemLinkGroup {
  const entries: Array<{ rel: string; id: number; index: number }> = [];
  (relations ?? []).forEach((relation, index) => {
    if (!isWorkItemLinkRelation(relation.rel)) return;
    const id = parseWorkItemIdFromRelationUrl(relation.url);
    if (id == null || !relation.rel) return;
    entries.push({ rel: relation.rel, id, index });
  });

  if (entries.length === 0) {
    return { linkType: '', targetIds: [], relationIndexes: [] };
  }

  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.rel, (counts.get(entry.rel) ?? 0) + 1);
  }

  let linkType = entries[0]!.rel;
  let best = 0;
  for (const [rel, count] of counts) {
    if (count > best) {
      best = count;
      linkType = rel;
    }
  }

  const matching = entries.filter((entry) => entry.rel === linkType);
  return {
    linkType,
    targetIds: matching.map((entry) => entry.id),
    relationIndexes: matching.map((entry) => entry.index),
  };
}

/** Remove relation patches; highest index first so earlier indexes stay valid. */
export function buildWorkItemLinkRemovePatches(
  relationIndexes: number[],
): JsonPatchOperation[] {
  return [...new Set(relationIndexes)]
    .filter((index) => Number.isInteger(index) && index >= 0)
    .sort((a, b) => b - a)
    .map((index) => ({
      op: 'remove' as const,
      path: `/relations/${index}`,
    }));
}

/**
 * Diff current link editor state against the links that were loaded for editing.
 */
export function buildWorkItemLinkUpdatePatches(params: {
  organization: string;
  linkType: string;
  linkedIds: string[];
  existing: ExistingWorkItemLinkGroup;
}): JsonPatchOperation[] {
  const linkType = params.linkType.trim();
  const linkedIds = [...new Set(params.linkedIds.map((id) => id.trim()).filter(Boolean))];
  const existing = params.existing;
  const operations: JsonPatchOperation[] = [];

  if (!linkType || linkedIds.length === 0) {
    if (existing.relationIndexes.length > 0) {
      operations.push(...buildWorkItemLinkRemovePatches(existing.relationIndexes));
    }
    return operations;
  }

  if (linkType === existing.linkType) {
    const current = new Set(linkedIds);
    const removeIndexes = existing.targetIds
      .map((id, index) => ({
        id: String(id),
        relationIndex: existing.relationIndexes[index]!,
      }))
      .filter((entry) => !current.has(entry.id))
      .map((entry) => entry.relationIndex);
    operations.push(...buildWorkItemLinkRemovePatches(removeIndexes));

    const existingIds = new Set(existing.targetIds.map(String));
    const toAdd = linkedIds
      .filter((id) => !existingIds.has(id))
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);
    operations.push(
      ...buildWorkItemLinkPatches({
        organization: params.organization,
        linkType,
        targetIds: toAdd,
      }),
    );
    return operations;
  }

  operations.push(...buildWorkItemLinkRemovePatches(existing.relationIndexes));
  operations.push(
    ...buildWorkItemLinkPatches({
      organization: params.organization,
      linkType,
      targetIds: linkedIds.map((id) => Number(id)),
    }),
  );
  return operations;
}
