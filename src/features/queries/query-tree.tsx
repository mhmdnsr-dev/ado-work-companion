'use client';

import { ChevronRight, Link2, List, ListTree, Loader2 } from 'lucide-react';

import type { QueryHierarchyItem } from '@core/types';
import { FolderIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

/** Flat, tree, and direct-links queries read differently, so their glyphs differ. */
export function QueryTypeGlyph({
  type,
  className,
}: {
  type?: string;
  className?: string;
}) {
  if (type === 'tree') return <ListTree className={className} aria-hidden />;
  if (type === 'oneHop') return <Link2 className={className} aria-hidden />;
  return <List className={className} aria-hidden />;
}

export function QueryTree({
  nodes,
  depth,
  selectedId,
  expandedIds,
  loadingFolderId,
  onSelect,
  onToggle,
}: {
  nodes: QueryHierarchyItem[];
  depth: number;
  selectedId: string | null;
  expandedIds: Set<string>;
  loadingFolderId: string | null;
  onSelect: (item: QueryHierarchyItem) => void;
  onToggle: (folder: QueryHierarchyItem) => void;
}) {
  return (
    <ul
      role={depth === 0 ? 'tree' : 'group'}
      aria-label={depth === 0 ? 'Saved queries' : undefined}
      className="flex flex-col"
    >
      {nodes.map((item) => {
        const isFolder = Boolean(item.isFolder);
        const expanded = expandedIds.has(item.id);
        const children = item.children ?? [];
        return (
          <li
            key={item.id}
            role="treeitem"
            aria-expanded={isFolder ? expanded : undefined}
            aria-selected={selectedId === item.id}
          >
            <QueryRow
              item={item}
              depth={depth}
              selected={selectedId === item.id}
              expanded={expanded}
              loading={loadingFolderId === item.id}
              onActivate={() => (isFolder ? onToggle(item) : onSelect(item))}
            />
            {isFolder && expanded && children.length > 0 ? (
              <QueryTree
                nodes={children}
                depth={depth + 1}
                selectedId={selectedId}
                expandedIds={expandedIds}
                loadingFolderId={loadingFolderId}
                onSelect={onSelect}
                onToggle={onToggle}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** One 44px row per folder or query; the whole row is the target. */
export function QueryRow({
  item,
  depth,
  selected,
  expanded,
  loading,
  showPath = false,
  onActivate,
}: {
  item: QueryHierarchyItem;
  depth: number;
  selected: boolean;
  expanded: boolean;
  loading: boolean;
  /** Search results are flat, so they show where each query lives. */
  showPath?: boolean;
  onActivate: () => void;
}) {
  const isFolder = Boolean(item.isFolder);
  return (
    <button
      type="button"
      onClick={onActivate}
      disabled={loading}
      aria-label={
        isFolder ? `${expanded ? 'Collapse' : 'Expand'} ${item.name}` : undefined
      }
      className={cn(
        'flex min-h-control-lg w-full items-center gap-2.5 pe-4 text-left text-body transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset',
        isFolder && 'font-semibold',
        selected && 'bg-accent font-semibold',
      )}
      style={{ paddingInlineStart: 8 + depth * 16 }}
    >
      <span
        aria-hidden
        className="grid size-6 shrink-0 place-items-center text-muted-foreground"
      >
        {isFolder ? (
          loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ChevronRight
              className={cn('size-4 transition-transform', expanded && 'rotate-90')}
            />
          )
        ) : null}
      </span>
      {isFolder ? (
        <FolderIcon className="size-5 shrink-0 text-action" />
      ) : (
        <QueryTypeGlyph
          type={item.queryType}
          className="size-5 shrink-0 text-muted-foreground"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col py-2">
        <span className="truncate">{item.name}</span>
        {showPath && item.path ? (
          <span className="truncate text-meta text-muted-foreground">{item.path}</span>
        ) : null}
      </span>
    </button>
  );
}
