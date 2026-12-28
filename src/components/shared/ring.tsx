import { cn } from '@/lib/utils';

/** A circle filled clockwise by a share from 0 to 1. Decorative: write the numbers beside or in it. */
export function Ring({
  share,
  thickness,
  gap = 0,
  className,
}: {
  share: number;
  /** Of 32, the whole width. */
  thickness: number;
  /** Room around it, of 32. */
  gap?: number;
  className?: string;
}) {
  const radius = 16 - gap - thickness / 2;
  const length = 2 * Math.PI * radius;
  const circle = { cx: 16, cy: 16, r: radius };
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 32"
      fill="none"
      strokeWidth={thickness}
      className={cn('shrink-0', className)}
    >
      <circle {...circle} className="stroke-track" />
      {share > 0 ? (
        <circle
          {...circle}
          className="stroke-hours transition-[stroke-dasharray] duration-moderate"
          strokeDasharray={`${Math.min(1, share) * length} ${length}`}
          transform="rotate(-90 16 16)"
        />
      ) : null}
    </svg>
  );
}
