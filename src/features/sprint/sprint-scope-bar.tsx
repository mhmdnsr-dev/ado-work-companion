'use client';

import { useState } from 'react';
import { ChevronDown, RefreshCw } from 'lucide-react';

import { PeopleIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { SprintScopeSheet } from '@/features/sprint/sprint-scope-sheet';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { cn } from '@/lib/utils';

/** Team and members in one button: just its icon on phones, where refresh is in the sheet. */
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
        className={cn('min-w-0', team && 'max-md:w-control max-md:px-0')}
        onClick={() => setOpen(true)}
        aria-label={`Change team and members. Now ${team || 'no team'}, ${memberLabel}`}
      >
        <PeopleIcon className="icon-work size-5 shrink-0" />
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
        className="text-muted-foreground max-md:hidden"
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
