'use client';

import { useState } from 'react';
import { CalendarRange, UserRound, X } from 'lucide-react';

import type { BulkChange } from '@core/domain';
import type { WorkItem } from '@core/types';
import { MoveIcon } from '@/components/icons';
import { BulkChangeSheet } from '@/features/work-items/bulk-change-sheet';
import type { Selection } from '@/hooks';

const ACTIONS = [
  { kind: 'state', label: 'Move to', Icon: MoveIcon },
  { kind: 'sprint', label: 'Sprint', Icon: CalendarRange },
  { kind: 'assignee', label: 'Assign', Icon: UserRound },
] as const;

/**
 * What to do with the ticked rows. It takes the tab bar's place on phones
 * (the tab bar hides itself while this is on the page).
 */
export function SelectionBar({
  selection,
  items,
  project,
  onUpdated,
}: {
  selection: Selection;
  /** Every item that can be ticked, with its latest values. */
  items: readonly WorkItem[];
  project: string;
  onUpdated: () => Promise<void>;
}) {
  const [kind, setKind] = useState<BulkChange['kind'] | null>(null);
  if (!selection.active) return null;
  const selected = items.filter((item) => selection.ids.has(item.id!));
  const none = selected.length === 0;

  return (
    <>
      <div
        role="region"
        aria-label="Selected items"
        data-selection-bar
        className="fixed inset-x-3 bottom-[calc(--spacing(3)+env(safe-area-inset-bottom))] z-bar mx-auto flex h-16 max-w-md items-center gap-0.5 rounded-bar bg-sidebar p-1.25 text-sidebar-foreground shadow-floating [--icon-cut:var(--sidebar)] md:left-[--spacing(67)]"
      >
        <button
          type="button"
          aria-label="Stop selecting"
          onClick={selection.stop}
          className="grid h-full w-control shrink-0 place-items-center rounded-bar-item transition-colors hover:bg-sidebar-accent focus-visible:rounded-bar-item focus-visible:ring-on-fill focus-visible:ring-offset-sidebar"
        >
          <X className="size-5" aria-hidden />
        </button>
        <p role="status" className="bar-text flex min-w-0 flex-1 flex-col items-center">
          <span className="text-heading tabular-nums">{selected.length}</span> selected
        </p>
        {ACTIONS.map(({ kind: action, label, Icon }) => (
          <button
            key={action}
            type="button"
            disabled={none}
            onClick={() => setKind(action)}
            className="bar-text flex h-full min-w-control-lg shrink-0 flex-col items-center justify-center gap-0.5 rounded-bar-item px-1 transition-colors hover:bg-sidebar-accent focus-visible:rounded-bar-item focus-visible:ring-on-fill focus-visible:ring-offset-sidebar disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon className="size-5.25" aria-hidden />
            {label}
          </button>
        ))}
      </div>
      {kind ? (
        <BulkChangeSheet
          kind={kind}
          items={selected}
          project={project}
          onUpdated={onUpdated}
          onSaved={(ids) => selection.setAll(ids, false)}
          onClose={(done) => {
            setKind(null);
            if (done) selection.stop();
          }}
        />
      ) : null}
    </>
  );
}
