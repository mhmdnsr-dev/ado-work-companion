'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

import { cn } from '@/lib/utils';

/** A section that stays out of the way until asked for. Loads its content on open. */
export function Disclosure({
  title,
  level = 3,
  hint,
  description,
  defaultOpen = false,
  className,
  children,
}: {
  title: ReactNode;
  /** Its heading's level: 2 right under a page's title. */
  level?: 2 | 3;
  /** A count or short status next to the title. */
  hint?: ReactNode;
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
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <section className={cn('rounded-xl bg-card', className)}>
      <Heading>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
            setOpened(true);
          }}
          className="flex min-h-13 w-full items-center gap-3 px-4 text-left font-semibold focus-visible:rounded-xl"
        >
          <span className={cn('min-w-0 flex-1', description && 'py-2.5')}>
            {title}
            {description ? (
              <span className="block text-meta text-muted-foreground">{description}</span>
            ) : null}
          </span>
          {hint ? <span className="text-meta text-muted-foreground">{hint}</span> : null}
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 text-muted-foreground transition-transform duration-(--duration-quick)',
              open && 'rotate-180',
            )}
          />
        </button>
      </Heading>
      <div id={id} hidden={!open} className="px-4 pt-1 pb-4">
        {opened ? children : null}
      </div>
    </section>
  );
}
