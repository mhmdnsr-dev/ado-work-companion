'use client';

import { useState } from 'react';

import { PersonAvatar } from '@/components/shared/person-avatar';
import { TickBox } from '@/components/shared/tick-box';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { cn } from '@/lib/utils';

/** Up to here everyone is in view, so a search box would only take room. */
const WITHOUT_SEARCH = 6;

/** Whose work to show: tick one person or several. Nobody ticked is everyone. */
export function MemberPicker({ scope }: { scope: SprintScope }) {
  const { memberOptions, memberIds, membersQuery, team } = scope;
  const [search, setSearch] = useState('');
  const wanted = search.trim().toLowerCase();
  const shown = memberOptions.filter(({ label, account }) =>
    `${label} ${account}`.toLowerCase().includes(wanted),
  );
  const everyone = memberIds.length === 0;

  return (
    <div role="group" aria-labelledby="members-label" className="space-y-1">
      <div className="flex items-center justify-between gap-3">
        <h3 id="members-label" className="text-label">
          Members
        </h3>
        <Button
          type="button"
          variant="ghost"
          aria-pressed={everyone}
          className={cn('-me-3 px-3 text-action', everyone && 'bg-accent')}
          onClick={() => scope.changeMembers([])}
        >
          Everyone
        </Button>
      </div>
      {memberOptions.length > WITHOUT_SEARCH ? (
        <Input
          type="search"
          dir="auto"
          autoComplete="off"
          aria-label="Search members"
          placeholder="Search members"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      ) : null}
      {shown.length > 0 ? (
        <ul className="-mx-3 space-y-0.5 py-1">
          {shown.map(({ id, name, label, account }) => {
            const checked = memberIds.includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() =>
                    scope.changeMembers(
                      checked
                        ? memberIds.filter((other) => other !== id)
                        : [...memberIds, id],
                    )
                  }
                  className={cn(
                    'flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left transition-colors focus-visible:ring-offset-0 focus-visible:ring-inset',
                    checked ? 'bg-accent' : 'hover:bg-muted/60',
                  )}
                >
                  <TickBox checked={checked} />
                  <span className="min-w-0 flex-1">
                    <span dir="auto" className="block text-item break-words">
                      {label}
                    </span>
                    {account ? (
                      <span className="block truncate text-meta text-muted-foreground">
                        {account}
                      </span>
                    ) : null}
                  </span>
                  <PersonAvatar name={name} size="sm" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p role="status" className="py-3 text-meta text-muted-foreground">
          {!team
            ? 'Select a team first.'
            : membersQuery.isLoading
              ? 'Loading members…'
              : membersQuery.isError
                ? 'Could not load the members. Refresh to try again.'
                : 'No matches'}
        </p>
      )}
    </div>
  );
}
