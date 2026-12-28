'use client';

import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import {
  HIERARCHY_CHILD_REL,
  HIERARCHY_PARENT_REL,
  fieldString,
  isWorkItemLinkRelation,
  parseWorkItemIdFromRelationUrl,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { StateLabel } from '@/features/work-items/state-label';
import { TypeChip } from '@/features/work-items/type-chip';

const LABELS: Record<string, string> = {
  [HIERARCHY_PARENT_REL]: 'Parent',
  [HIERARCHY_CHILD_REL]: 'Child',
  'System.LinkTypes.Related': 'Related',
  'System.LinkTypes.Dependency-Forward': 'Successor',
  'System.LinkTypes.Dependency-Reverse': 'Predecessor',
  'System.LinkTypes.Duplicate-Forward': 'Duplicate',
  'System.LinkTypes.Duplicate-Reverse': 'Duplicate of',
};

export interface LinkedItem {
  id: number;
  label: string;
}

/** Links to other work items, split into children and the rest. */
export function linkedItems(item: WorkItem): {
  children: LinkedItem[];
  others: LinkedItem[];
  pages: string[];
} {
  const children: LinkedItem[] = [];
  const others: LinkedItem[] = [];
  const pages: string[] = [];
  for (const { rel, url } of item.relations ?? []) {
    if (rel === 'Hyperlink' && /^https?:/i.test(url ?? '')) pages.push(url!);
    if (!isWorkItemLinkRelation(rel)) continue;
    const id = parseWorkItemIdFromRelationUrl(url);
    if (id == null) continue;
    const label = LABELS[rel!] ?? 'Linked';
    (rel === HIERARCHY_CHILD_REL ? children : others).push({ id, label });
  }
  return { children, others, pages };
}

export function LinkedItems({
  links,
  pages = [],
  project,
  typeLookup,
  stateLookup,
  onOpen,
}: {
  links: LinkedItem[];
  pages?: string[];
  project: string;
  typeLookup?: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  onOpen: (id: number) => void;
}) {
  const { api, settings } = useConnection();
  const ids = links.map((link) => link.id);
  const query = useQuery({
    queryKey: [
      ...adoQueryKeys.workItems.list(settings.organization, project, {
        view: 'linked',
      }),
      ids,
    ],
    enabled: Boolean(api && ids.length > 0),
    queryFn: ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return fetchWorkItemsByIds(api, project, ids, signal);
    },
  });
  const byId = new Map(query.data?.map((item) => [item.id, item]));

  if (query.isLoading) return <Skeleton className="h-14 rounded-lg" />;
  return (
    <ul className="-mx-4 divide-y divide-border">
      {links.map(({ id, label }) => {
        const item = byId.get(id);
        const title = item ? fieldString(item, 'System.Title') : `#${id}`;
        const type = item ? fieldString(item, 'System.WorkItemType') : '';
        return (
          <li key={`${label}-${id}`}>
            <button
              type="button"
              // Not loaded isn't the same as not allowed.
              disabled={!item && Boolean(query.data)}
              onClick={() => onOpen(id)}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left focus-visible:rounded-lg enabled:hover:bg-muted/60"
            >
              <TypeChip type={type} typeLookup={typeLookup} />
              <span className="min-w-0 flex-1">
                <span dir="auto" className="line-clamp-2 text-item break-words">
                  {title}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-meta text-muted-foreground">
                  {item ? (
                    <>
                      {[label, type].filter(Boolean).join(' · ')}
                      <StateLabel
                        state={fieldString(item, 'System.State')}
                        category={workItemStateCategory(item, stateLookup)}
                      />
                    </>
                  ) : (
                    `${label} · ${query.data ? 'can’t be opened with your access' : 'could not be loaded'}`
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
      {pages.map((url) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center gap-3 px-4 py-2.5 text-item"
          >
            <ExternalLink className="size-5 shrink-0 text-action" aria-hidden />
            <span className="min-w-0 break-all">{url}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
