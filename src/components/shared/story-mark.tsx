import { cn } from '@/lib/utils';

/** One symbol per story colour, in the order of `--tone-1` to `8`, so colour is never the only sign. */
const SYMBOLS = [
  'M12 3l2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.6l-5.5 3.1 1.3-6.1L3.2 9.4l6.2-.7z',
  'M12 3c3.7 4.4 6 7.3 6 10.6a6 6 0 0 1-12 0C6 10.3 8.3 7.4 12 3z',
  'M12 20C5 15.5 3.5 12 3.5 9A4.3 4.3 0 0 1 12 7.8 4.3 4.3 0 0 1 20.5 9c0 3-1.5 6.5-8.5 11z',
  'M4.5 19.5C3.5 9.5 9.5 4 20 4c0 10.5-5.5 16.5-15.5 15.5z',
  'M12.5 2.5c.5 3.5 5.5 5.5 5.5 11a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5.2.2 1.5.8 2.3 1.8 2.7-.3-3.5.5-6.5 2.2-8.5z',
  'M20 14.5A8.7 8.7 0 1 1 10 3.7a7.2 7.2 0 0 0 10 10.8z',
  'M7.8 7.2a4.2 4.2 0 0 1 8.400 0v.6h.6a4.2 4.2 0 0 1 0 8.400h-.6v.6a4.2 4.2 0 0 1-8.400 0v-.6h-.6a4.2 4.2 0 0 1 0-8.400h.6z',
  'M12 2.5l7 9.5-7 9.5L5 12z',
];

/**
 * A User Story's bookmark. The colour comes from the nearest `data-tone`; pass
 * the same number for its symbol. Decorative: the story's name is beside it.
 */
export function StoryMark({ color, className }: { color?: number; className?: string }) {
  const symbol = color ? SYMBOLS[color - 1] : undefined;
  return (
    <svg
      aria-hidden
      data-slot="story-mark"
      viewBox="0 0 32 37"
      className={cn('h-6.5 w-5.5 shrink-0 text-tone-mark', className)}
    >
      <path
        d="M7 0h18a7 7 0 0 1 7 7v27.5a2 2 0 0 1-2.9 1.8L16 29.5 2.9 36.3A2 2 0 0 1 0 34.5V7a7 7 0 0 1 7-7z"
        fill="currentColor"
      />
      {symbol ? (
        <path d={symbol} transform="translate(5.5 4) scale(.88)" fill="var(--on-fill)" />
      ) : null}
    </svg>
  );
}
