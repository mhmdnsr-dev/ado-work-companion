import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * The type styles in globals.css (DESIGN.md > Type). Without them, tailwind-merge
 * takes `text-meta` for a colour and drops it beside `text-muted-foreground`.
 */
const TYPE_STYLES = [
  'display',
  'title',
  'heading',
  'item',
  'body',
  'label',
  'meta',
  'micro',
];

const twMerge = extendTailwindMerge({ extend: { theme: { text: TYPE_STYLES } } });

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Toasts render outside modal layers. Tapping one (e.g. "Undo") must not count
 * as an outside interaction that closes the sheet or dialog underneath.
 */
export function ignoreToastInteractions(event: {
  target: EventTarget | null;
  preventDefault(): void;
}) {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) {
    event.preventDefault();
  }
}
