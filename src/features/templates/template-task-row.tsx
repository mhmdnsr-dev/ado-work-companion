import { Check } from 'lucide-react';

import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** One task of a template: ticked to add it, or already added. */
export function TemplateTaskRow({
  title,
  hours,
  id,
  exists,
  ticked,
  error,
  disabled,
  onToggle,
}: {
  title: string;
  hours: number | null;
  /** The new item's number, once it's added. */
  id: number | undefined;
  /** The story has a task with this title. */
  exists: boolean;
  ticked: boolean;
  /** Why it could not be added. */
  error: string | undefined;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={ticked || Boolean(id)}
        disabled={disabled || Boolean(id)}
        onClick={onToggle}
        className="flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <span
          aria-hidden
          className={cn(
            'grid size-6 shrink-0 place-items-center rounded-[0.4rem] border-2',
            ticked || id
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-muted-foreground',
          )}
        >
          {ticked || id ? <Check className="size-4" strokeWidth={3.5} /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span
            dir="auto"
            className="block text-[0.9375rem] leading-5 font-semibold break-words"
          >
            {title}
          </span>
          {id || exists ? (
            <span className="block text-sm text-muted-foreground">
              {' '}
              {id ? `Added as #${id}` : 'Already under this story'}
            </span>
          ) : null}
          {error ? (
            <span className="block text-sm break-words text-destructive"> {error}</span>
          ) : null}
        </span>
        {hours === null ? null : (
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {' '}
            {formatHours(hours)} h
          </span>
        )}
      </button>
    </li>
  );
}
