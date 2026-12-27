import { describe, expect, it } from 'vitest';

import { AdoClientError } from '../types/errors';
import type { WorkItemComment } from '../types/metadata';
import type { WorkItem } from '../types/work-items';
import { sendAnyway, type OfflineChange } from './offline-queue';
import {
  sendQueue,
  type OfflineQueueApi,
  type OfflineQueueStore,
} from './offline-sender';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const offline = () => new AdoClientError({ message: 'offline', kind: 'network' });
const refused = (statusCode: number) =>
  new AdoClientError({ message: 'No.', kind: 'http', statusCode });

/** Azure DevOps, with a connection that can fail before or after a write. */
class FakeAdo {
  revisions: WorkItem[] = [
    {
      id: 101,
      rev: 1,
      fields: {
        'System.State': 'Active',
        'System.ChangedBy': { id: 'them' },
        [REMAINING]: 8,
        [COMPLETED]: 2,
      },
    },
  ];
  comments: WorkItemComment[] = [];
  drop: () => 'no' | 'before' | 'after' = () => 'no';
  refuse: number | null = null;

  get item() {
    return this.revisions.at(-1)!;
  }

  change(fields: Record<string, unknown>, by = 'them') {
    this.revisions.push({
      ...this.item,
      rev: this.item.rev! + 1,
      fields: { ...this.item.fields, ...fields, 'System.ChangedBy': { id: by } },
    });
  }

  private async write(run: () => void) {
    if (this.refuse) throw refused(this.refuse);
    const drop = this.drop();
    if (drop === 'before') throw offline();
    run();
    if (drop === 'after') throw offline();
  }

  api: OfflineQueueApi = {
    getItem: async () => this.item,
    listRevisions: async (_, from) => this.revisions.filter(({ rev }) => rev! >= from),
    save: (_, rev, operations) =>
      this.write(() => {
        if (rev !== this.item.rev) throw refused(412);
        this.change(
          Object.fromEntries(
            operations.map(({ path, value }) => [path.replace('/fields/', ''), value]),
          ),
          'me',
        );
      }),
    listComments: async () => [...this.comments].reverse(),
    addComment: (_, text) =>
      this.write(() => {
        this.comments.push({
          id: this.comments.length + 1,
          text,
          createdBy: { id: 'me' },
        });
      }),
  };
}

function setup(...changes: Partial<OfflineChange>[]) {
  const entries = new Map<string, OfflineChange>();
  changes.forEach((change, index) => {
    const id = String(index);
    entries.set(id, {
      id,
      organization: 'org',
      project: 'proj',
      userId: 'me',
      itemId: 101,
      itemTitle: 'Implement search',
      createdAt: index,
      status: 'waiting',
      attempts: [],
      ...change,
    } as OfflineChange);
  });
  const store: OfflineQueueStore = {
    list: async () => structuredClone([...entries.values()]),
    put: async (list) => list.forEach((entry) => entries.set(entry.id, entry)),
    remove: async (ids) => ids.forEach((id) => entries.delete(id)),
  };
  const ado = new FakeAdo();
  let now = 1_000_000;
  return {
    ado,
    entries,
    wait: (ms: number) => (now += ms),
    send: (userId = 'me') =>
      sendQueue({ store, api: ado.api, organization: 'org', userId, now: () => now }),
  };
}

const hours = { kind: 'hours', hours: 1.5 } as const;
const move = { kind: 'state', from: 'Active', to: 'Resolved' } as const;
const comment = { kind: 'comment', html: 'On my way' } as const;

describe('sendQueue', () => {
  it('sends in order, on top of what changed meanwhile', async () => {
    const { ado, entries, send } = setup(hours, comment, move);
    ado.change({ [COMPLETED]: 4, [REMAINING]: 6 });
    const { sent } = await send();
    expect(sent.map(({ kind }) => kind)).toEqual(['hours', 'comment', 'state']);
    expect(entries.size).toBe(0);
    expect(ado.item.fields).toMatchObject({
      [COMPLETED]: 5.5,
      [REMAINING]: 4.5,
      'System.State': 'Resolved',
    });
  });

  it.each(['before', 'after'] as const)(
    'logs hours once when the connection drops %s they arrive',
    async (when) => {
      const { ado, entries, send } = setup(hours);
      ado.drop = () => when;
      expect((await send()).sent).toHaveLength(0);
      expect(entries.size).toBe(1);
      ado.drop = () => 'no';
      // Someone else logs in between, so the numbers alone can't tell.
      ado.change({ [COMPLETED]: Number(ado.item.fields![COMPLETED]) + 3 });
      expect((await send()).sent).toHaveLength(1);
      expect(ado.item.fields![COMPLETED]).toBe(6.5);
    },
  );

  it.each(['before', 'after'] as const)(
    'comments once when the connection drops %s it arrives, and looks only later',
    async (when) => {
      const { ado, send, wait } = setup(comment);
      ado.drop = () => when;
      await send();
      ado.drop = () => 'no';
      const soon = await send();
      expect(soon.sent).toHaveLength(when === 'after' ? 1 : 0);
      if (when === 'before') expect(soon.retryMs).toBeGreaterThan(0);
      wait(61_000);
      await send();
      expect(ado.comments).toHaveLength(1);
    },
  );

  it('asks before sending a comment that may be there already', async () => {
    const { ado, entries, send, wait } = setup(comment);
    ado.drop = () => 'before';
    await send();
    ado.drop = () => 'no';
    ado.comments.push({ id: 1, text: 'From my laptop', createdBy: { id: 'me' } });
    wait(61_000);
    await send();
    const asked = entries.get('0')!;
    expect(asked.status).toBe('unsure');
    entries.set('0', sendAnyway(asked));
    await send();
    expect(ado.comments).toHaveLength(2);
  });

  it('asks when the state changed, holds that item back, and goes on with others', async () => {
    const { ado, entries, send } = setup(move, hours, { ...comment, itemId: 102 });
    ado.change({ 'System.State': 'Closed' });
    const { sent } = await send();
    expect(sent.map(({ kind }) => kind)).toEqual(['comment']);
    expect(entries.get('0')).toMatchObject({ status: 'conflict', theirs: 'Closed' });
    entries.set('0', sendAnyway(entries.get('0')!));
    await send();
    expect(entries.size).toBe(0);
    expect(ado.item.fields).toMatchObject({
      'System.State': 'Resolved',
      [COMPLETED]: 3.5,
    });
  });

  it('counts a state someone else already chose as done', async () => {
    const { ado, entries, send } = setup(move);
    ado.change({ 'System.State': 'Resolved' });
    await send();
    expect(entries.size).toBe(0);
    expect(ado.item.rev).toBe(2);
  });

  it('asks when a typed "still left" no longer fits', async () => {
    const { ado, entries, send } = setup({ ...hours, hours: 8, left: 2, leftSeen: 8 });
    ado.change({ [REMAINING]: 20 });
    await send();
    expect(entries.get('0')).toMatchObject({ status: 'conflict', theirs: 20 });
  });

  it('shows a refusal, and waits when signing in again would help', async () => {
    const { ado, entries, send } = setup(move);
    ado.refuse = 401;
    expect((await send()).retryMs).not.toBeNull();
    expect(entries.get('0')).toMatchObject({ status: 'waiting', attempts: [] });
    ado.refuse = 400;
    await send();
    expect(entries.get('0')).toMatchObject({ status: 'failed', message: 'No.' });
  });

  it('never sends for someone else', async () => {
    const { ado, entries, send } = setup(hours);
    await send('them');
    expect(entries.size).toBe(1);
    expect(ado.item.rev).toBe(1);
  });

  it('lands every change exactly once, whatever fails', async () => {
    let seed = 7;
    const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
    for (let run = 0; run < 300; run += 1) {
      const second = { ...comment, html: 'Second' };
      const { ado, entries, send, wait } = setup(
        hours,
        comment,
        { ...hours, hours: 2 },
        second,
      );
      let others = 0;
      ado.drop = () => {
        const chance = random();
        return chance < 0.3 ? 'before' : chance < 0.6 ? 'after' : 'no';
      };
      for (let tries = 0; entries.size > 0 && tries < 100; tries += 1) {
        await send();
        wait(61_000);
        if (random() < 0.3) {
          others += 1;
          ado.change({ [COMPLETED]: Number(ado.item.fields![COMPLETED]) + 1 });
        }
      }
      expect(entries.size).toBe(0);
      expect(ado.item.fields![COMPLETED]).toBe(2 + 3.5 + others);
      expect(ado.comments.map(({ text }) => text)).toEqual(['On my way', 'Second']);
    }
  });
});
