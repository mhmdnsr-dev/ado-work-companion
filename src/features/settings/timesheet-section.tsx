'use client';

import { Minus, Plus } from 'lucide-react';

import { ClockIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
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
      icon={ClockIcon}
      color="icon-time"
      title="Timesheet"
      description="From Azure DevOps, until you change it here. Changes stay on this device."
      labelledBy="settings-timesheet"
    >
      <div className="space-y-5 divide-y divide-border [&>*:not(:last-child)]:pb-5">
        <DailyTarget />
        <WorkingDays teamDays={teamDays} />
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
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="font-semibold">Daily target</h3>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="icon"

            aria-label="Half an hour less"
            disabled={loading || target <= 0.5}
            onClick={() => step(-0.5)}
          >
            <Minus className="size-4" />
          </Button>
          <output
            aria-live="polite"
            className="min-w-16 text-center font-semibold tabular-nums"
          >
            {loading ? '–' : target} h
          </output>
          <Button
            type="button"
            variant="secondary"
            size="icon"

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
          className="mt-3 w-full sm:w-auto"
          onClick={() => setTarget(null)}
        >
          Use my sprint capacity
        </Button>
      ) : null}
    </div>
  );
}
