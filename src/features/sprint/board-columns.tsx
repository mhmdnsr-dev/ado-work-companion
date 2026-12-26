import type { SprintBoard, SprintProgressCategory } from '@core/domain';
import { StateDot } from '@/features/work-items/state-dot';
import { cn } from '@/lib/utils';

export const COLUMN_LABELS: Record<SprintProgressCategory, string> = {
  proposed: 'To do',
  inProgress: 'In progress',
  resolved: 'Resolved',
  completed: 'Done',
};

/** Phones show one column at a time; these pick which. */
export function BoardColumnPicker({
  board,
  column,
  onChange,
}: {
  board: SprintBoard;
  column: SprintProgressCategory;
  onChange: (column: SprintProgressCategory) => void;
}) {
  return (
    <div role="group" aria-label="Column" className="flex gap-1 rounded-xl bg-card p-1">
      {board.columns.map((category) => {
        const active = category === column;
        return (
          <button
            key={category}
            type="button"
            aria-pressed={active}
            aria-label={`${COLUMN_LABELS[category]}, ${board.counts[category]}`}
            onClick={() => onChange(category)}
            className={cn(
              'flex min-h-14 min-w-0 flex-auto flex-col items-center justify-center rounded-lg px-1.5 text-xs font-semibold transition-colors',
              active ? 'bg-story text-story-foreground' : 'hover:bg-muted',
            )}
          >
            <span className="flex items-center gap-1.5 text-lg leading-6 font-bold tabular-nums">
              <StateDot
                category={category}
                // The ring keeps dark dots visible on the ink fill.
                className={active ? 'ring-2 ring-story-foreground' : undefined}
              />
              {board.counts[category]}
            </span>
            {COLUMN_LABELS[category]}
          </button>
        );
      })}
    </div>
  );
}
