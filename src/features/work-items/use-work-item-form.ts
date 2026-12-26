'use client';

import { useMemo, useState } from 'react';

import {
  buildWorkItemEditPatches,
  buildWorkItemLinkUpdatePatches,
  extractExistingWorkItemLinkGroup,
  workItemFormValues,
  type WorkItemFormValues,
} from '@core/domain';
import type { JsonPatchOperation, WorkItem } from '@core/types';

interface LinkEdit {
  linkType: string;
  linkedIds: string[];
}

interface Edits {
  /** The version the person was looking at when they started typing. */
  base: WorkItem;
  values: Partial<WorkItemFormValues>;
  links?: LinkEdit;
}

/**
 * The details form. It holds only what was changed, so a quick update that
 * reloads the item refreshes the other fields and keeps what was typed.
 */
export function useWorkItemForm(item: WorkItem, organization: string) {
  const [edits, setEdits] = useState<Edits | null>(null);
  const base = edits?.base ?? item;
  const values: WorkItemFormValues = useMemo(
    () => ({ ...workItemFormValues(item), ...edits?.values }),
    [item, edits],
  );
  const existingLinks = useMemo(
    () => extractExistingWorkItemLinkGroup(base.relations),
    [base],
  );
  const links: LinkEdit = edits?.links ?? {
    linkType: existingLinks.linkType,
    linkedIds: existingLinks.targetIds.map(String),
  };

  function setValue(key: keyof WorkItemFormValues, value: string) {
    setEdits((current) => {
      const from = current?.base ?? item;
      const next = { ...current?.values, [key]: value };
      if (value === workItemFormValues(from)[key]) delete next[key];
      if (Object.keys(next).length === 0 && !current?.links) return null;
      return { ...current, base: from, values: next };
    });
  }

  function setLinks(next: LinkEdit) {
    setEdits((current) => ({
      base: current?.base ?? item,
      values: current?.values ?? {},
      links: next,
    }));
  }

  function operations(): JsonPatchOperation[] {
    if (!edits) return [];
    return [
      ...buildWorkItemEditPatches(base, {
        ...workItemFormValues(base),
        ...edits.values,
      }),
      ...(edits.links
        ? buildWorkItemLinkUpdatePatches({
            organization,
            ...edits.links,
            existing: existingLinks,
          })
        : []),
    ];
  }

  return {
    base,
    values,
    links,
    dirty: edits !== null,
    setValue,
    setLinks,
    operations,
    discard: () => setEdits(null),
    /**
     * After a conflict: keep the typed fields, now on top of the latest
     * version. Link edits are dropped, because replaying a whole list could
     * remove links someone else just added.
     */
    rebase: (latest: WorkItem) =>
      setEdits((current) =>
        current && Object.keys(current.values).length > 0
          ? { base: latest, values: current.values }
          : null,
      ),
  };
}

export type WorkItemForm = ReturnType<typeof useWorkItemForm>;
