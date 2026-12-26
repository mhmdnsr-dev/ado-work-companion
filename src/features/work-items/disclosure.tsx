'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

import { cn } from '@/lib/utils';

/** A section that stays out of the way until asked for. Loads its content on open. */
export function Disclosure({
  title,
  hint,
  description,
  defaultOpen = false,
  className,
  children,
}: {
  title: string;
  /** A count or short status next to the title. */
  hint?: string;
  /** What's inside, in a few words, under the title. */
  description?: string;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  // Once opened it stays mounted, so half-typed edits survive closing it.
  const [opened, setOpened] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={cn('rounded-xl bg-card', className)}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
            setOpened(true);
          }}
          className="flex min-h-13 w-full items-center gap-3 px-4 text-left font-bold focus-visible:rounded-xl"
        >
          <span className={cn('min-w-0 flex-1', description && 'py-2.5')}>
            {title}
            {description ? (
              <span className="block text-sm font-normal text-muted-foreground">
                {description}
              </span>
            ) : null}
          </span>
          {hint ? (
            <span className="text-sm font-normal text-muted-foreground">{hint}</span>
          ) : null}
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 text-muted-foreground transition-transform duration-(--duration-quick)',
              open && 'rotate-180',
            )}
          />
        </button>
      </h3>
      <div id={id} hidden={!open} className="px-4 pt-1 pb-4">
        {opened ? children : null}
      </div>
    </section>
  );
}
