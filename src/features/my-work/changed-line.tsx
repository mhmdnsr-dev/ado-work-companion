import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

/** How many tasks others changed, with a way to clear the marks at once. */
export function ChangedLine({
  count,
  onSeen,
}: {
  count: number;
  /** Returns how to undo it. */
  onSeen: () => () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="flex min-h-13 items-center justify-between gap-3 rounded-xl bg-accent py-1 ps-4 pe-1.5">
      <p className="text-label">
        {count === 1 ? '1 task' : `${count} tasks`} changed by others
      </p>
      <Button
        type="button"
        variant="ghost"
        className="h-11 shrink-0 px-3 text-action"
        onClick={() => {
          const undo = onSeen();
          toast.success('Marked as seen', { action: { label: 'Undo', onClick: undo } });
        }}
      >
        Mark as seen
      </Button>
    </div>
  );
}
