import Link from 'next/link';

import type { SprintTimeLeft } from '@core/domain';
import { MyDaysOff } from '@/features/sprint/my-days-off';
import { counted, hoursText } from '@/features/sprint/sprint-text';
import type { SprintCapacity } from '@/features/sprint/use-sprint-capacity';
import { hoursSourceText } from '@/features/timesheet';
import { Disclosure } from '@/features/work-items/disclosure';

/** The sum behind "your time", for anyone who wants to check it. */
export function SprintTimeDetails({
  time,
  capacity: { hoursPerDay, hoursSource, ownWorkingDays },
}: {
  time: SprintTimeLeft;
  capacity: SprintCapacity;
}) {
  return (
    <Disclosure
      title="How your time is worked out"
      description={`${hoursText(hoursPerDay)} a day, ${hoursSourceText(hoursSource)}`}
    >
      <div className="space-y-2 text-meta text-muted-foreground">
        <p>{timeSum(time, hoursPerDay)}.</p>
        <p>
          {ownWorkingDays
            ? 'Only the working days you set in Settings count.'
            : 'Only your team’s working days count.'}
          {time.daysOff > 0
            ? ` ${counted(time.daysOff, 'day', 'days')} off not counted.`
            : ''}{' '}
          Hours you already logged today are taken out.
        </p>
        <MyDaysOff />
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center font-semibold text-action underline"
        >
          Change my hours and days
        </Link>
      </div>
    </Disclosure>
  );
}

/** "4 working days × 8 h + 5.5 h today". */
function timeSum(time: SprintTimeLeft, hoursPerDay: number): string {
  const parts = [
    time.daysAfterToday > 0
      ? `${counted(time.daysAfterToday, 'working day', 'working days')} × ${hoursText(hoursPerDay)}`
      : '',
    time.hoursToday > 0 ? `${hoursText(time.hoursToday)} today` : '',
  ].filter(Boolean);
  return parts.join(' + ') || 'No working time left in this sprint';
}
