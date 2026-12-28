import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

/** The square of a row to tick. Decorative: the row itself is the checkbox. */
export function TickBox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-6 shrink-0 place-items-center rounded-check border-2',
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-muted-foreground',
      )}
    >
      {checked ? <Check className="size-4" strokeWidth={3.5} /> : null}
    </span>
  );
}
