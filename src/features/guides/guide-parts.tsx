import type { ReactNode } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import Link from 'next/link';

const LINK = 'font-semibold text-action underline underline-offset-4';

export function GuideSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-heading text-balance">{title}</h2>
      {children}
    </section>
  );
}

/** Numbered, for things done in this order. */
export function GuideSteps({ steps }: { steps: { title: string; text?: ReactNode }[] }) {
  return (
    <ol className="space-y-5">
      {steps.map(({ title, text }, index) => (
        <li key={title} className="flex gap-3.5">
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-label text-primary-foreground"
          >
            {index + 1}
          </span>
          <div className="min-w-0 pt-1">
            <h3 className="text-item">{title}</h3>
            {text ? <p className="mt-0.5 text-muted-foreground">{text}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A name and what it means, one under the other on every screen. */
export function GuideTerms({ terms }: { terms: { name: string; text: ReactNode }[] }) {
  return (
    <dl className="divide-y rounded-xl bg-card px-card md:px-5">
      {terms.map(({ name, text }) => (
        <div key={name} className="py-3.5">
          <dt className="text-item">{name}</dt>
          <dd className="mt-0.5 text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function GuideNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="flex gap-3 rounded-xl bg-accent p-4">
      <Info className="mt-0.5 size-5 shrink-0 text-action" aria-hidden />
      <div className="min-w-0">
        <p className="text-item">{title}</p>
        <p className="mt-0.5">{children}</p>
      </div>
    </aside>
  );
}

/** A page of this app. */
export function To({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={LINK}>
      {children}
    </Link>
  );
}

/** Another website, in a new tab. */
export function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      {/* The space keeps the icon on the line of the last word. */}
      <span className="whitespace-nowrap">
        {'\u00a0'}
        <ExternalLink className="inline size-3.5" aria-hidden />
      </span>
      <span className="sr-only"> (new tab)</span>
    </a>
  );
}
