import { cn } from '@/lib/utils';

export type ScreenshotName = 'my-work' | 'timesheet' | 'inbox' | 'board';

/**
 * A phone screen in the visitor's theme, cut off at the bottom by its box.
 * Made by `npm run docs:screenshots`, and kept out of the offline copy.
 */
export function Screenshot({
  name,
  alt,
  first = false,
  className,
}: {
  name: ScreenshotName;
  alt: string;
  /** In view when the page opens, so it is not loaded late. */
  first?: boolean;
  className?: string;
}) {
  const src = (theme: 'light' | 'dark') => `/noprecache/home/${name}-${theme}.webp`;
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-80 overflow-hidden rounded-t-device border-6 border-b-0 border-sidebar bg-sidebar',
        className,
      )}
    >
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={src('dark')} />
        <img
          src={src('light')}
          alt={alt}
          width={560}
          height={1212}
          loading={first ? 'eager' : 'lazy'}
          fetchPriority={first ? 'high' : undefined}
          className="block h-auto w-full rounded-t-device-screen"
        />
      </picture>
    </div>
  );
}
