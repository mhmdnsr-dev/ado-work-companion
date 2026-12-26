import type { ReactNode } from 'react';

/** One settings card: what it's about, a line on what it does, then the control. */
export function SettingsSection({
  title,
  description,
  labelledBy,
  children,
}: {
  title: string;
  description?: string;
  labelledBy: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className="rounded-xl bg-card p-5">
      <h2 id={labelledBy} className="text-lg font-bold">
        {title}
      </h2>
      {description ? (
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
