import { APP_INFO } from '@core/constants';
import { BrandMark } from './brand-mark';
import { cn } from '@/lib/utils';

/** The icon with the name beside it. */
export function BrandLockup({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <BrandMark size={52} />
      <p className="max-w-40 text-[1.375rem] leading-6 font-extrabold tracking-tight">
        {APP_INFO.name}
      </p>
    </div>
  );
}
