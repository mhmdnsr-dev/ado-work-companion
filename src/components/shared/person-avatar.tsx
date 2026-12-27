import { nameInitials, personColor } from '@core/domain';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'size-7 text-micro',
  md: 'size-9 text-micro',
  lg: 'size-10 text-label',
};

/** A person's initials in their own colour. Decorative: write the name beside it. */
export function PersonAvatar({
  name,
  size = 'md',
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  /** Empty when nobody is known. */
  name: string;
  size?: keyof typeof SIZES;
}) {
  return (
    <span
      aria-hidden
      data-tone={name ? personColor(name) : undefined}
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-tone-soft text-foreground',
        SIZES[size],
        className,
      )}
      {...props}
    >
      {nameInitials(name) || '?'}
    </span>
  );
}
