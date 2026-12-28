'use client';

import { RefreshCw } from 'lucide-react';

import { SearchableSelect } from '@/components/shared/searchable-select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { useMediaQuery } from '@/hooks';
import { cn } from '@/lib/utils';
import { from } from '@/lib/screens';

export function SprintScopeSheet({
  scope,
  open,
  refreshing,
  onRefresh,
  onOpenChange,
}: {
  scope: SprintScope;
  open: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const desktop = useMediaQuery(from('md'));
  const { teams, teamsQuery, membersQuery, team, teamOptions, memberKey, memberOptions } =
    scope;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={desktop ? 'right' : 'bottom'}
        showCloseButton={false}
        className={cn(
          'gap-0 p-0',
          desktop ? 'w-full sm:max-w-md' : 'mobile-safe-bottom max-h-[88dvh]',
        )}
      >
        <SheetHeader className="px-panel pt-5 pb-2">
          <SheetTitle className="text-heading">Sprint scope</SheetTitle>
          <SheetDescription>
            Pick the team whose current sprint to show, and whose work.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-4 px-panel py-3">
          <div className="space-y-2">
            <Label htmlFor="dashboard-team">Team</Label>
            <SearchableSelect
              label="Team"
              id="dashboard-team"
              value={team}
              onChange={scope.changeTeam}
              options={teamOptions}
              placeholder={teamsQuery.isLoading ? 'Loading teams…' : 'Select team'}
              searchPlaceholder="Search teams…"
              disabled={teamsQuery.isLoading || teams.length === 0}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dashboard-member">Member</Label>
            <SearchableSelect
              label="Member"
              id="dashboard-member"
              value={memberKey}
              onChange={scope.changeMember}
              options={memberOptions}
              placeholder={
                !team
                  ? 'Select a team first'
                  : membersQuery.isLoading
                    ? 'Loading members…'
                    : 'Me'
              }
              searchPlaceholder="Search members…"
              disabled={!team || membersQuery.isLoading}
            />
          </div>
        </div>
        <SheetFooter className="flex-row gap-2 px-panel pt-3 pb-5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1 text-label md:hidden"
            disabled={refreshing || !team}
            onClick={onRefresh}
          >
            <RefreshCw
              className={cn('size-4', refreshing && 'animate-spin')}
              aria-hidden
            />
            Refresh
          </Button>
          <SheetClose asChild>
            <Button type="button" size="lg" className="flex-1">
              Done
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
