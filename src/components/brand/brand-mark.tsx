import Image from 'next/image';

import { cn } from '@/lib/utils';

/** The app icon. Decorative: the app's name is always written next to it or on the page. */
export function BrandMark({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src="/brand/icon.svg"
      alt=""
      width={size}
      height={size}
      unoptimized
      priority
      className={cn('shrink-0', className)}
    />
  );
}
