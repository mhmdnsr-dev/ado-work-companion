'use client';

import { useState } from 'react';
import { ChevronDown, RefreshCw, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SprintScopeSheet } from '@/features/sprint/sprint-scope-sheet';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { cn } from '@/lib/utils';

/** Team and member in one button: just its icon on phones, where refresh is in the sheet. */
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
      <Button
        type="button"
        variant="outline"
        className={cn('h-11 min-w-0 gap-2', team && 'max-md:w-11 max-md:px-0')}
        onClick={() => setOpen(true)}
        aria-label={`Change team and member. Now ${team || 'no team'}, ${memberLabel}`}
      >
        <Users className="size-5 shrink-0" aria-hidden />
        <span className={cn('truncate', team && 'max-md:hidden')}>
          {team ||
            (teamsQuery.isLoading || findingTeam ? 'Loading teams…' : 'Select team')}
          <span className="text-muted-foreground"> · {isMe ? 'Me' : memberLabel}</span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground max-md:hidden"
          aria-hidden
        />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 text-muted-foreground max-md:hidden"
        aria-label="Refresh"
        title="Refresh"
        disabled={refreshing || !team}
        onClick={onRefresh}
      >
        <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
      </Button>
      <SprintScopeSheet
        refreshing={refreshing}
        onRefresh={onRefresh}
        scope={scope}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
