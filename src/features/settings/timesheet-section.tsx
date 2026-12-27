'use client';

import { Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DaysOff } from '@/features/settings/days-off';
import { SettingsSection } from '@/features/settings/settings-section';
import { useTeamDays } from '@/features/settings/use-team-days';
import { WorkingDays } from '@/features/settings/working-days';
import { hoursSourceText, useHoursPerDay } from '@/features/timesheet';
import { useDailyTarget } from '@/hooks';

/** My hours and days. All follow Azure DevOps until changed here. */
export function TimesheetSection() {
  const teamDays = useTeamDays();
  return (
    <SettingsSection
      title="Timesheet"
      description="Your hours and days, from Azure DevOps. What you change here stays on this device, and sets your time left in the sprint."
      labelledBy="settings-timesheet"
    >
      <div className="space-y-5 divide-y divide-border [&>*:not(:last-child)]:pb-5">
        <DailyTarget />
        <WorkingDays teamDays={teamDays} />
        <DaysOff teamDays={teamDays} />
      </div>
    </SettingsSection>
  );
}

/** Hours per day: my capacity in Azure DevOps, or my own number. */
function DailyTarget() {
  const [own, setTarget] = useDailyTarget();
  const { hours: target, source, loading } = useHoursPerDay();
  const step = (delta: number) => setTarget(Math.min(24, Math.max(0.5, target + delta)));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Daily target</h3>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-11"
            aria-label="Half an hour less"
            disabled={loading || target <= 0.5}
            onClick={() => step(-0.5)}
          >
            <Minus className="size-4" />
          </Button>
          <output
            aria-live="polite"
            className="w-16 text-center font-semibold tabular-nums"
          >
            {loading ? '–' : target} h
          </output>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-11"
            aria-label="Half an hour more"
            disabled={loading || target >= 24}
            onClick={() => step(0.5)}
          >
            <Plus className="size-4" />
          </Button>
        </div>
      </div>
      <p className="mt-2 text-meta text-muted-foreground">
        {loading
          ? 'Looking up your sprint capacity…'
          : `${target} hours a day is ${hoursSourceText(source)}.`}
      </p>
      {own !== null ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3 h-11 w-full sm:w-auto"
          onClick={() => setTarget(null)}
        >
          Use my sprint capacity
        </Button>
      ) : null}
    </div>
  );
}
