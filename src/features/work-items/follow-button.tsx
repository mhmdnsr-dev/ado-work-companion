import { Loader2 } from 'lucide-react';

import { FollowIcon } from '@/components/icons';
import { useFollow } from '@/features/work-items/use-follow';
import { cn } from '@/lib/utils';

/** Follow, on the task screen. The bell is blue while I follow the item. */
export function FollowButton({ id, className }: { id: number; className?: string }) {
  const { following, saving, setFollowing } = useFollow(id);
  const loading = following === undefined || saving;
  return (
    <button
      type="button"
      aria-pressed={following ?? false}
      aria-busy={loading}
      disabled={loading}
      onClick={() => setFollowing(!following)}
      className={cn(
        'flex h-control shrink-0 items-center gap-1.5 rounded-full ps-3 pe-4 text-label transition-colors focus-visible:rounded-full',
        'bg-card text-foreground',
        className,
      )}
    >
      {loading ? (
        <Loader2 className="size-5 animate-spin" aria-hidden />
      ) : (
        <FollowIcon
          className={cn('size-5', following ? 'text-action' : 'text-muted-foreground')}
        />
      )}
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
