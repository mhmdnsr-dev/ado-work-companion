import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * The type styles in theme.css (DESIGN.md > Type). Without them, tailwind-merge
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

/** Our other names in theme.css. `design-standard.test.ts` keeps these the same. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: TYPE_STYLES,
      radius: [
        'column',
        'badge',
        'check',
        'folder',
        'field',
        'panel',
        'sheet',
        'bar',
        'bar-item',
        'device',
        'device-screen',
      ],
      shadow: ['raised', 'floating', 'control', 'dock', 'panel', 'marker'],
      ease: ['standard', 'emphasized', 'slide', 'turn'],
      spacing: [
        'page',
        'card',
        'panel',
        'control',
        'control-md',
        'control-field',
        'control-lg',
      ],
    },
    classGroups: {
      duration: [{ duration: ['quick', 'short', 'moderate', 'long', 'slow'] }],
      z: [{ z: ['raised', 'sticky', 'header', 'bar', 'overlay'] }],
    },
  },
});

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
