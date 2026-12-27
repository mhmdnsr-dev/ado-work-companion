import Link from 'next/link';

import { fieldString, identityDisplayName } from '@core/domain';
import type { SprintData } from '@/features/sprint/use-sprint-data';
import { STATE_DOT_CLASS } from '@/features/work-items/state-dot';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import { cn } from '@/lib/utils';

/** The list stays short; the full one lives in Search. */
const OPEN_WORK_LIMIT = 20;

const LABELS = {
  completed: 'done',
  resolved: 'resolved',
  inProgress: 'in progress',
  proposed: 'not started',
};

/** How far the items are, then the ones still open. */
export function SprintItems({
  data: { openWork, breakdown, typeLookup, stateLookup },
  isMemberView,
  onOpen,
}: {
  data: SprintData;
  isMemberView: boolean;
  onOpen: (id: number) => void;
}) {
  const total = breakdown.reduce((sum, { count }) => sum + count, 0);
  // Done first, so the bar fills from the start.
  const slices = [...breakdown].reverse();
  const done = total - openWork.length;

  return (
    <section
      aria-labelledby="sprint-items-heading"
      className="overflow-hidden rounded-xl bg-card pt-5 pb-1.5"
    >
      <div className="space-y-3 px-4 pb-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="sprint-items-heading" className="text-heading">
            Items
          </h2>
          {total > 0 ? (
            <p className="text-meta text-muted-foreground tabular-nums">
              {done} of {total} done
            </p>
          ) : null}
        </div>
        {total > 0 ? (
          <div
            role="img"
            aria-label={slices
              .map(({ category, count }) => `${count} ${LABELS[category]}`)
              .join(', ')}
            className="flex h-2 gap-0.5"
          >
            {slices.map(({ category, count }) => (
              <span
                key={category}
                className={cn(
                  'min-w-1 basis-0 first:rounded-s-sm last:rounded-e-sm',
                  STATE_DOT_CLASS[category],
                )}
                style={{ flexGrow: count }}
              />
            ))}
          </div>
        ) : null}
        {openWork.length === 0 ? (
          <p className="pb-3 text-meta text-muted-foreground">
            {total > 0
              ? 'Everything here is done. Nice.'
              : 'No tasks in this sprint yet. Tasks you add to it show up here.'}
          </p>
        ) : null}
      </div>
      {openWork.length > 0 ? (
        <ul className="divide-y divide-border">
          {openWork.slice(0, OPEN_WORK_LIMIT).map((item) => (
            <li key={item.id} className="flex">
              <WorkItemRow
                item={item}
                typeLookup={typeLookup}
                stateLookup={stateLookup}
                meta={[
                  fieldString(item, 'System.State'),
                  // Whose it is only matters when several people are listed.
                  isMemberView
                    ? ''
                    : identityDisplayName(item.fields?.['System.AssignedTo']) ||
                      'Unassigned',
                ]}
                onOpen={onOpen}
                className="pe-4"
              />
            </li>
          ))}
        </ul>
      ) : null}
      {openWork.length > OPEN_WORK_LIMIT ? (
        <p className="border-t border-border px-4 py-3 text-meta text-muted-foreground">
          Showing {OPEN_WORK_LIMIT} of {openWork.length} open.{' '}
          <Link href="/search" className="font-semibold text-action underline">
            See all in Search
          </Link>
        </p>
      ) : null}
    </section>
  );
}
