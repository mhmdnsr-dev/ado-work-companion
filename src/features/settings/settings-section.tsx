import type { ComponentType, ReactNode, SVGProps } from 'react';

import { cn } from '@/lib/utils';

/** One settings card: an icon and what it's about, a line on what it does, then the control. */
export function SettingsSection({
  icon: Icon,
  color,
  title,
  description,
  labelledBy,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** The icon's colour, such as `icon-time`. */
  color: string;
  title: string;
  description?: string;
  labelledBy: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className="rounded-xl bg-card p-panel">
      <div className="flex items-center gap-3">
        <Icon className={cn('size-6 shrink-0', color)} />
        <h2 id={labelledBy} className="min-w-0 text-heading break-words">
          {title}
        </h2>
      </div>
      {description ? (
        <p className="mt-2 text-meta text-muted-foreground">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
