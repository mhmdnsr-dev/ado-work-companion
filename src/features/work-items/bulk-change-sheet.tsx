'use client';

import { useState } from 'react';
import { ArrowRight, ChevronLeft, Loader2 } from 'lucide-react';

import { fieldString, planBulkChange, type BulkChange } from '@core/domain';
import type { WorkItem } from '@core/types';
import { Button } from '@/components/ui/button';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { BulkValuePicker, type BulkValue } from '@/features/work-items/bulk-value-picker';
import { useBulkChange, type BulkFailure } from '@/features/work-items/use-bulk-change';

const TITLES = { state: 'Move to', sprint: 'Change sprint', assignee: 'Assign to' };

const count = (number: number) => `${number} item${number === 1 ? '' : 's'}`;

/** "Move 3 items to Closed", and "3 items moved to Closed" once it's done. */
function wording(kind: BulkChange['kind'], { value, label }: BulkValue) {
  if (kind === 'assignee')
    return value
      ? { verb: 'Assign', rest: `to ${label}`, outcome: `assigned to ${label}` }
      : { verb: 'Unassign', rest: '', outcome: 'unassigned' };
  return { verb: 'Move', rest: `to ${label}`, outcome: `moved to ${label}` };
}

const titleOf = (item: WorkItem) => fieldString(item, 'System.Title') || 'Untitled';

/** One change for all selected items: pick the value, check the list, save. */
export function BulkChangeSheet({
  kind,
  items,
  project,
  onUpdated,
  onSaved,
  onClose,
}: {
  kind: BulkChange['kind'];
  items: readonly WorkItem[];
  project: string;
  onUpdated: () => Promise<void>;
  /** These are done and need no tick any more. */
  onSaved: (ids: number[]) => void;
  /** `done` is true when nothing is left to change. */
  onClose: (done: boolean) => void;
}) {
  const [picked, setPicked] = useState<BulkValue | null>(null);
  const [failures, setFailures] = useState<BulkFailure[]>([]);
  const { progress, save } = useBulkChange({ project, onUpdated });
  const saving = progress !== null;
  const plan = picked ? planBulkChange(items, { kind, value: picked.value }) : null;
  const words = picked ? wording(kind, picked) : null;
  const reasons = new Map(failures.map(({ item, reason }) => [item.id, reason]));

  async function submit() {
    if (!plan || !words || saving) return;
    const result = await save(plan.steps, kind, words.outcome);
    if (result.failures.length === 0) return onClose(true);
    setFailures(result.failures);
    onSaved([...result.savedIds, ...plan.unchanged.map((item) => item.id!)]);
  }

  return (
    <ActionSheet
      title={TITLES[kind]}
      subject={`${count(items.length)} selected`}
      // Leaving halfway would hide what was saved and what wasn't.
      onClose={() => !saving && onClose(false)}
    >
      {!picked || !plan || !words ? (
        <BulkValuePicker kind={kind} items={items} project={project} onPick={setPicked} />
      ) : (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-bold break-words">
              {failures.length > 0
                ? `${count(failures.length)} not changed`
                : `${words.verb} ${count(plan.steps.length)} ${words.rest}`.trim()}
            </h3>
            <p className="text-sm text-muted-foreground">
              {failures.length > 0
                ? `${failures.length === 1 ? 'It stays' : 'They stay'} selected, so you can try again.`
                : plan.steps.length === 0
                  ? 'Nothing to change. They all have this already.'
                  : 'Azure DevOps may email the people involved.'}
            </p>
          </div>

          {plan.steps.length > 0 ? (
            <ul
              aria-label="What changes"
              className="divide-y divide-border rounded-xl border border-border"
            >
              {plan.steps.map(({ item, from }) => (
                <li key={item.id} className="px-4 py-3">
                  <p
                    dir="auto"
                    className="line-clamp-2 text-[0.9375rem] leading-5 font-semibold break-words"
                  >
                    {titleOf(item)}
                  </p>
                  <p className="mt-1 text-sm break-words text-muted-foreground">
                    {item.id} · {from}
                    <ArrowRight className="mx-1.5 inline size-3.5" aria-label="to" />
                    <span className="font-semibold text-foreground">{picked.label}</span>
                  </p>
                  {reasons.has(item.id) ? (
                    <p className="mt-1 text-sm break-words text-destructive">
                      {reasons.get(item.id)}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {plan.steps.length > 0 && plan.unchanged.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              {count(plan.unchanged.length)} already{' '}
              {plan.unchanged.length === 1 ? 'has' : 'have'} this and won’t change.
            </p>
          ) : null}

          <div className="sticky bottom-0 -mx-5 -mb-5 flex gap-2 bg-card px-5 pt-2 pb-5">
            <Button
              type="button"
              variant="outline"
              className="h-12 px-4"
              disabled={saving}
              onClick={() => {
                setFailures([]);
                setPicked(null);
              }}
            >
              <ChevronLeft className="size-4" aria-hidden />
              Back
            </Button>
            <Button
              type="button"
              className="h-12 min-w-0 flex-1"
              disabled={saving || plan.steps.length === 0}
              onClick={() => void submit()}
            >
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {saving
                ? `Saving ${progress} of ${plan.steps.length}`
                : failures.length > 0
                  ? 'Try again'
                  : `${words.verb} ${count(plan.steps.length)}`}
            </Button>
          </div>
        </div>
      )}
    </ActionSheet>
  );
}
