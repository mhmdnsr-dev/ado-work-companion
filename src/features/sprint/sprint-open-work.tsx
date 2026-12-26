import Link from 'next/link';
import { CircleCheck } from 'lucide-react';

import {
  fieldString,
  identityDisplayName,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { EmptyState } from '@/components/shared/states';
import { WorkItemRow } from '@/features/work-items/work-item-row';

/** The phone list stays short; the full list lives in Search. */
const OPEN_WORK_LIMIT = 20;

export function SprintOpenWork({
  openWork,
  typeLookup,
  stateLookup,
  isMe,
  isMemberView,
  onOpen,
}: {
  openWork: WorkItem[];
  typeLookup: WorkItemTypeLookup;
  stateLookup: WorkItemStateLookup;
  isMe: boolean;
  isMemberView: boolean;
  onOpen: (id: number) => void;
}) {
  return (
    <section aria-labelledby="open-work-heading" className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-1.5">
        <h2 id="open-work-heading" className="text-lg font-bold">
          {isMe ? 'Your open work' : 'Open work'}{' '}
          <span className="text-sm font-normal text-muted-foreground tabular-nums">
            {openWork.length}
          </span>
        </h2>
        <Link
          href="/search"
          className="touch-target flex items-center text-sm font-bold text-action hover:underline"
        >
          All work items
        </Link>
      </div>
      {openWork.length === 0 ? (
        <EmptyState
          icon={CircleCheck}
          title="Nothing open in this sprint"
          description="Everything here is done. Nice."
        />
      ) : (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card">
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
          {openWork.length > OPEN_WORK_LIMIT ? (
            <p className="px-1.5 text-sm text-muted-foreground">
              Showing {OPEN_WORK_LIMIT} of {openWork.length}.{' '}
              <Link href="/search" className="font-semibold text-action hover:underline">
                See all in Search
              </Link>
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
