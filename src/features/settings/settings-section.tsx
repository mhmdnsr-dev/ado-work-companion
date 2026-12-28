import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/** One settings card: an icon and what it's about, a line on what it does, then the control. */
export function SettingsSection({
  icon: Icon,
  title,
  description,
  labelledBy,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  labelledBy: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className="rounded-xl bg-card p-panel">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-accent text-action">
          <Icon className="size-5" aria-hidden />
        </span>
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
