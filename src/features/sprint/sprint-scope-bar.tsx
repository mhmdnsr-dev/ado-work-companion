'use client';

import { useState } from 'react';
import { ChevronDown, RefreshCw, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SprintScopeSheet } from '@/features/sprint/sprint-scope-sheet';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { cn } from '@/lib/utils';

/** Team and member in one button, with refresh beside it. */
export function SprintScopeBar({
  scope,
  refreshing,
  onRefresh,
}: {
  scope: SprintScope;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { team, teamsQuery, findingTeam, memberLabel, isMe } = scope;
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="touch-target h-11 min-w-0 flex-1 justify-start gap-2 md:flex-none"
          onClick={() => setOpen(true)}
          aria-label={`Change team and member. Now ${team || 'no team'}, ${memberLabel}`}
        >
          <Users className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">
            {team ||
              (teamsQuery.isLoading || findingTeam ? 'Loading teams…' : 'Select team')}
            <span className="text-muted-foreground"> · {isMe ? 'Me' : memberLabel}</span>
          </span>
          <ChevronDown
            className="ms-auto size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="touch-target size-11 shrink-0 text-muted-foreground"
          aria-label="Refresh"
          title="Refresh"
          disabled={refreshing || !team}
          onClick={onRefresh}
        >
          <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
        </Button>
      </div>
      <SprintScopeSheet scope={scope} open={open} onOpenChange={setOpen} />
    </>
  );
}
