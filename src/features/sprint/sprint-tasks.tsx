import type { SprintStateSlice } from '@core/domain';
import { BoardIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { STATE_DOT_CLASS, StateDot } from '@/features/work-items/state-dot';
import { cn } from '@/lib/utils';

const LABELS = {
  completed: 'done',
  resolved: 'resolved',
  inProgress: 'in progress',
  proposed: 'not started',
};

/** How far the tasks are, by state. The tasks themselves are on the Board. */
export function SprintTasks({
  breakdown,
  onSeeBoard,
}: {
  breakdown: SprintStateSlice[];
  onSeeBoard: () => void;
}) {
  const total = breakdown.reduce((sum, { count }) => sum + count, 0);
  const done = breakdown.find(({ category }) => category === 'completed')?.count ?? 0;
  // Done first, so the bar fills from the start.
  const slices = [...breakdown].reverse();

  return (
    <section
      aria-labelledby="sprint-tasks-heading"
      className="space-y-3 rounded-xl bg-card px-card py-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="sprint-tasks-heading" className="text-heading">
          Tasks
        </h2>
        {total > 0 ? (
          <p className="text-meta text-muted-foreground tabular-nums">
            {done} of {total} done
          </p>
        ) : null}
      </div>
      {total > 0 ? (
        <>
          <div aria-hidden className="flex h-2 gap-0.5">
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
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-meta tabular-nums">
            {slices.map(({ category, count }) => (
              <li key={category} className="flex items-center gap-1.5">
                <StateDot category={category} />
                {count} {LABELS[category]}
              </li>
            ))}
          </ul>
          {done === total ? (
            <p className="text-meta text-muted-foreground">
              Everything here is done. Nice.
            </p>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="h-auto min-h-control-md w-full py-2 text-label whitespace-normal"
            onClick={onSeeBoard}
          >
            <BoardIcon className="icon-sprint size-5" />
            See them on the Board
          </Button>
        </>
      ) : (
        <p className="text-meta text-muted-foreground">
          No tasks in this sprint yet. Tasks you add to it show up here.
        </p>
      )}
    </section>
  );
}
