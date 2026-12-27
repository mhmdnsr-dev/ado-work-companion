'use client';

import { Clock, Loader2, MessageCircleQuestion } from 'lucide-react';

import { htmlToPlainText, sendAnyway, type OfflineChange } from '@core/domain';
import { Button } from '@/components/ui/button';
import {
  needsAnswer,
  useItemWaiting,
  useOfflineQueue,
} from '@/features/offline/use-offline-queue';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cancelChange, replaceChange } from '@/lib/offline-queue';
import { cn } from '@/lib/utils';

function describe(change: OfflineChange): string {
  if (change.kind === 'state') return `Move to ${change.to}`;
  if (change.kind === 'hours')
    return `Log ${formatHours(change.hours)} h${change.left == null ? '' : `, ${formatHours(change.left)} h left`}`;
  return htmlToPlainText(change.html);
}

interface Answer {
  label: string;
  run: () => Promise<void>;
}

/** What stands in the way, both values, and the choices. */
function question(change: OfflineChange): { text: string; answers: Answer[] } {
  const send = (label: string, next = sendAnyway(change)): Answer => ({
    label,
    run: () => replaceChange(next),
  });
  const drop = (label: string): Answer => ({ label, run: () => cancelChange(change.id) });

  if (change.status === 'conflict' && change.kind === 'state')
    return {
      text: `Someone moved it to ${change.theirs}. You saw ${change.from} and chose ${change.to}.`,
      answers: [send(`Move to ${change.to}`), drop(`Keep ${change.theirs}`)],
    };
  if (change.status === 'conflict' && change.kind === 'hours') {
    const hours = (value?: string | number | null) =>
      value == null ? 'nothing' : `${formatHours(Number(value))} h`;
    return {
      text: `It has ${hours(change.theirs)} left now. You saw ${hours(change.leftSeen)}, and set ${hours(change.left)}.`,
      answers: [
        send(`Leave ${hours(change.left)}`),
        send(`Only log ${hours(change.hours)}`, {
          ...sendAnyway(change),
          left: undefined,
        } as OfflineChange),
        drop('Don’t log it'),
      ],
    };
  }
  if (change.status === 'unsure')
    return {
      text: 'The connection dropped while sending, so this comment may be there already. Check the comments first.',
      answers: [send('Send it again'), drop('It’s there')],
    };
  return {
    text: change.message ?? 'Azure DevOps refused it.',
    answers: [send('Try again'), drop('Delete')],
  };
}

function Change({
  change,
  sending,
  showItem,
}: {
  change: OfflineChange;
  sending: boolean;
  showItem: boolean;
}) {
  const asks = needsAnswer(change) ? question(change) : null;
  return (
    <li className="space-y-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p dir="auto" className="line-clamp-3 text-item break-words">
            {describe(change)}
          </p>
          {showItem ? (
            <p dir="auto" className="truncate text-meta text-muted-foreground">
              #{change.itemId} {change.itemTitle}
            </p>
          ) : null}
        </div>
        {asks ? null : sending ? (
          <span className="flex min-h-11 shrink-0 items-center gap-2 text-label">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Sending
          </span>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="-me-3 h-11 shrink-0 px-3 text-action"
            aria-label={`Cancel: ${describe(change)}`}
            onClick={() => void cancelChange(change.id)}
          >
            Cancel
          </Button>
        )}
      </div>
      {asks ? (
        <>
          <p className="text-meta break-words">{asks.text}</p>
          <div className="flex flex-wrap gap-2">
            {/* None stands out: only the person knows which is right. */}
            {asks.answers.map(({ label, run }) => (
              <Button
                key={label}
                type="button"
                variant="secondary"
                className="h-11 px-4"
                onClick={() => void run()}
              >
                {label}
              </Button>
            ))}
          </div>
        </>
      ) : null}
    </li>
  );
}

/** Changes not sent yet: cancel them, or answer when the item changed meanwhile. */
export function WaitingChanges({
  itemId,
  kinds,
  plain = false,
}: {
  /** Only this item's. All of them without it. */
  itemId?: number;
  kinds?: OfflineChange['kind'][];
  /** Without the card, inside a sheet. */
  plain?: boolean;
}) {
  const { changes, sendingId } = useOfflineQueue();
  const shown = changes.filter(
    (change) =>
      (itemId == null || change.itemId === itemId) &&
      (!kinds || kinds.includes(change.kind)),
  );
  if (shown.length === 0) return null;
  const asks = shown.some(needsAnswer);
  const Icon = asks ? MessageCircleQuestion : Clock;
  const label = asks ? 'Needs your answer' : 'Waiting to be sent';
  return (
    <section
      // A task shows its comments apart from the rest.
      aria-label={kinds?.includes('comment') ? `Comments: ${label}` : label}
      className={cn(!plain && 'rounded-xl bg-card p-4')}
    >
      {plain ? null : (
        <h3 className="mb-2 flex items-center gap-2 text-label text-muted-foreground">
          <Icon className="size-4 shrink-0" aria-hidden />
          {label}
        </h3>
      )}
      <ul className="divide-y divide-border">
        {shown.map((change) => (
          <Change
            key={change.id}
            change={change}
            sending={sendingId === change.id}
            showItem={itemId == null}
          />
        ))}
      </ul>
    </section>
  );
}

/** On a task in a list: something about it isn't sent yet. */
export function WaitingMark({ itemId }: { itemId: number }) {
  const waiting = useItemWaiting(itemId);
  if (!waiting) return null;
  const asks = waiting === 'Needs your answer';
  const Icon = asks ? MessageCircleQuestion : Clock;
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-label',
        asks ? 'bg-alert-soft text-alert-text' : 'bg-secondary text-foreground',
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {waiting}
    </span>
  );
}
