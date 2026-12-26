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
      {/* Lets the last row scroll clear of the bar. Phones have room for the tab bar. */}
      <div aria-hidden className="hidden h-20 md:block" />
      <div
        role="region"
        aria-label="Selected items"
        data-selection-bar
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex h-16 max-w-md items-center gap-0.5 rounded-[1.75rem] bg-sidebar p-[5px] text-sidebar-foreground shadow-lg [--icon-cut:var(--sidebar)] md:left-[calc(16rem+0.75rem)]"
      >
        <button
          type="button"
          aria-label="Stop selecting"
          onClick={selection.stop}
          className="grid h-full w-[44px] shrink-0 place-items-center rounded-[1.45rem] transition-colors hover:bg-sidebar-accent focus-visible:rounded-[1.45rem] focus-visible:ring-white focus-visible:ring-offset-sidebar"
        >
          <X className="size-5" aria-hidden />
        </button>
        <p
          role="status"
          className="flex min-w-0 flex-1 flex-col items-center text-xs leading-4 font-semibold"
        >
          <span className="text-lg leading-5.5 font-bold tabular-nums">
            {selected.length}
          </span>{' '}
          selected
        </p>
        {ACTIONS.map(({ kind: action, label, Icon }) => (
          <button
            key={action}
            type="button"
            disabled={none}
            onClick={() => setKind(action)}
            className="flex h-full min-w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[1.45rem] px-1 text-xs leading-4 font-semibold transition-colors hover:bg-sidebar-accent focus-visible:rounded-[1.45rem] focus-visible:ring-white focus-visible:ring-offset-sidebar disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon className="size-[21px]" aria-hidden />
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
