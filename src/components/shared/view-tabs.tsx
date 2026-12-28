import type { ComponentType, SVGProps } from 'react';

import { cn } from '@/lib/utils';

export interface ViewTab<Id extends string> {
  id: Id;
  label: string;
  Icon?: ComponentType<SVGProps<SVGSVGElement>>;
  /** The icon's colour, such as `icon-sprint`. */
  color?: string;
}

/** Two or three views of one screen. The whole width on phones. */
export function ViewTabs<Id extends string>({
  label,
  tabs,
  value,
  onChange,
  className,
}: {
  label: string;
  tabs: readonly ViewTab<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex rounded-bar bg-track p-0.5 max-md:w-full dark:bg-card',
        className,
      )}
    >
      {tabs.map(({ id, label: name, Icon, color }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn(
            'tab-text flex h-control flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-label transition-colors focus-visible:rounded-full md:px-4',
            value === id && 'bg-card dark:bg-track',
          )}
        >
          {Icon ? <Icon className={cn('size-5 shrink-0', color)} /> : null}
          {name}
        </button>
      ))}
    </div>
  );
}
