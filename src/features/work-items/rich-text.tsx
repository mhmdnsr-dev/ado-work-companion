'use client';

import {
  createElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { cn } from '@/lib/utils';

/** Formatting that may render. Any other tag shows its text only. */
const TAGS: Record<string, { tag: string; className?: string }> = {
  p: { tag: 'p' },
  div: { tag: 'div' },
  span: { tag: 'span' },
  b: { tag: 'strong' },
  strong: { tag: 'strong' },
  i: { tag: 'em' },
  em: { tag: 'em' },
  u: { tag: 'u' },
  s: { tag: 's' },
  strike: { tag: 's' },
  del: { tag: 's' },
  sub: { tag: 'sub' },
  sup: { tag: 'sup' },
  // The screen has its own headings, so these are bold text, not outline levels.
  ...Object.fromEntries(
    ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((name) => [
      name,
      { tag: 'p', className: 'pt-1 font-semibold' },
    ]),
  ),
  ul: { tag: 'ul', className: 'list-disc space-y-1 ps-5' },
  ol: { tag: 'ol', className: 'list-decimal space-y-1 ps-5' },
  li: { tag: 'li' },
  blockquote: { tag: 'blockquote', className: 'rounded-md bg-muted px-3 py-2' },
  code: {
    tag: 'code',
    className: 'rounded-sm bg-muted px-1 py-0.5 font-mono text-meta',
  },
  pre: {
    tag: 'pre',
    className:
      'rounded-md bg-muted px-3 py-2 font-mono text-meta break-words whitespace-pre-wrap',
  },
  table: { tag: 'table', className: 'w-full text-left text-meta' },
  thead: { tag: 'thead' },
  tbody: { tag: 'tbody' },
  tr: { tag: 'tr', className: 'border-b border-border' },
  th: { tag: 'th', className: 'p-1.5 align-top font-semibold' },
  td: { tag: 'td', className: 'p-1.5 align-top' },
};

const DROPPED = new Set([
  'script',
  'style',
  'template',
  'iframe',
  'object',
  'embed',
  'noscript',
  'svg',
  'math',
  'title',
]);

const MAX_DEPTH = 40;

/** Images pasted in ADO need the token, so they load through our proxy. */
function attachmentImageUrl(src: string, organization: string): string | null {
  try {
    const url = new URL(src);
    const [owner] = url.pathname.split('/').filter(Boolean);
    if (
      url.protocol !== 'https:' ||
      url.host !== 'dev.azure.com' ||
      owner?.toLowerCase() !== organization.toLowerCase() ||
      !/\/_apis\/wit\/attachments\/[0-9a-f-]{36}$/i.test(url.pathname)
    )
      return null;
    return `/api/ado${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

function render(node: Node, organization: string, key: number, depth: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (!(node instanceof Element) || depth > MAX_DEPTH) return null;
  const name = node.tagName.toLowerCase();
  if (DROPPED.has(name)) return null;
  if (name === 'br') return <br key={key} />;
  if (name === 'hr') return <hr key={key} className="border-border" />;
  if (name === 'img') {
    const alt = node.getAttribute('alt') || 'Image';
    const src = attachmentImageUrl(node.getAttribute('src') ?? '', organization);
    return src ? (
      // eslint-disable-next-line @next/next/no-img-element -- needs the session cookie
      <img
        key={key}
        src={src}
        alt={alt}
        loading="lazy"
        className="h-auto max-w-full rounded-md"
      />
    ) : (
      <em key={key}>[{alt}, only visible in Azure DevOps]</em>
    );
  }

  const children = [...node.childNodes].map((child, index) =>
    render(child, organization, index, depth + 1),
  );
  if (name === 'a') {
    if (node.hasAttribute('data-vss-mention'))
      return (
        <strong key={key} className="font-semibold">
          {children}
        </strong>
      );
    const href = node.getAttribute('href') ?? '';
    if (/^(https?:|mailto:)/i.test(href))
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold break-words underline underline-offset-2"
        >
          {children}
        </a>
      );
    return <span key={key}>{children}</span>;
  }
  const allowed = TAGS[name];
  if (!allowed) return <span key={key}>{children}</span>;
  return createElement(
    allowed.tag,
    { key, className: allowed.className },
    ...(children.length > 0 ? children : []),
  );
}

/**
 * Work item HTML, rebuilt as React elements from an allowlist. The markup is
 * parsed in an inert document and never inserted, so scripts, event handlers,
 * and styles can't get through.
 */
export function RichText({
  html,
  organization,
  clampClassName,
  className,
}: {
  html: string;
  organization: string;
  /** Collapses longer text behind "Show more", for example `max-h-40`. */
  clampClassName?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const content = useMemo(() => {
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    return [...body.childNodes].map((node, index) =>
      render(node, organization, index, 0),
    );
  }, [html, organization]);

  useEffect(() => {
    const element = ref.current;
    if (!element || !clampClassName) return;
    // Watches the size too: images and width changes can push text over.
    const observer = new ResizeObserver(() => {
      if (!expanded) setOverflows(element.scrollHeight > element.clientHeight + 4);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [clampClassName, expanded, content]);

  return (
    <div className={className}>
      <div
        ref={ref}
        dir="auto"
        className={cn(
          'space-y-2 overflow-hidden break-words [&_div:empty]:hidden [&_p:empty]:hidden',
          clampClassName && !expanded && clampClassName,
          overflows &&
            !expanded &&
            '[mask-image:linear-gradient(to_bottom,black_70%,transparent)]',
        )}
      >
        {content}
      </div>
      {overflows ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-control items-center text-label underline underline-offset-2"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  );
}
