import { FollowIcon } from '@/components/icons';
import { useFollow } from '@/features/work-items/use-follow';
import { cn } from '@/lib/utils';

/** Follow, on the task screen's blue. Filled white while I follow the item. */
export function FollowButton({ id, className }: { id: number; className?: string }) {
  const { following, saving, setFollowing } = useFollow(id);
  return (
    <button
      type="button"
      aria-pressed={following ?? false}
      aria-busy={saving}
      disabled={following === undefined || saving}
      onClick={() => setFollowing(!following)}
      className={cn(
        'flex h-11 shrink-0 items-center gap-1.5 rounded-full ps-3 pe-4 text-sm font-bold transition-colors focus-visible:rounded-full',
        following ? 'bg-primary-foreground text-primary' : 'bg-primary-soft',
        className,
      )}
    >
      <FollowIcon className="size-5" />
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
