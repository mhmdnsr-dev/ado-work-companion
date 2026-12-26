import { describe, expect, it, vi } from 'vitest';

import type { AdoTransport } from '../transport';
import { AdoClientError, WorkItemConflictError } from '../../types/errors';
import { getWorkItems, updateWorkItemFrom } from './work-items';

describe('getWorkItems', () => {
  it('drops null entries returned by errorPolicy=omit', async () => {
    const request = vi.fn().mockResolvedValue({
      data: {
        count: 3,
        value: [{ id: 1, fields: {} }, null, { id: 3, fields: {} }],
      },
      inspection: undefined,
    });
    const transport = {
      getProject: () => 'Project',
      request,
    } as unknown as AdoTransport;

    const result = await getWorkItems(transport, { ids: [1, 2, 3] });

    expect(request).toHaveBeenCalledOnce();
    expect(result.data.map((item) => item.id)).toEqual([1, 3]);
  });
});

describe('updateWorkItemFrom', () => {
  const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
  const base = { id: 5, rev: 3, fields: { [REMAINING]: 4 } };
  const operations = [{ op: 'add' as const, path: `/fields/${REMAINING}`, value: 2 }];
  const mismatch = () =>
    new AdoClientError({ kind: 'http', statusCode: 412, message: 'TF26071' });
  const transportWith = (request: ReturnType<typeof vi.fn>) =>
    ({ getProject: () => 'Project', request }) as unknown as AdoTransport;

  it('checks the revision the person saw', async () => {
    const request = vi.fn().mockResolvedValue({ data: { ...base, rev: 4 } });
    await updateWorkItemFrom(transportWith(request), { base, operations });
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0]![0].body).toEqual([
      { op: 'test', path: '/rev', value: 3 },
      ...operations,
    ]);
  });

  it('retries on the latest revision when only other fields changed', async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(mismatch())
      .mockResolvedValueOnce({ data: { ...base, rev: 9 } })
      .mockResolvedValueOnce({ data: { ...base, rev: 10 } });
    await updateWorkItemFrom(transportWith(request), { base, operations });
    expect(request.mock.calls[2]![0].body[0]).toEqual({
      op: 'test',
      path: '/rev',
      value: 9,
    });
  });

  it('never overwrites hours someone else changed', async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(mismatch())
      .mockResolvedValueOnce({ data: { id: 5, rev: 4, fields: { [REMAINING]: 1 } } });
    await expect(
      updateWorkItemFrom(transportWith(request), { base, operations }),
    ).rejects.toBeInstanceOf(WorkItemConflictError);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('passes other failures through', async () => {
    const failure = new AdoClientError({ kind: 'http', statusCode: 403, message: 'No' });
    const request = vi.fn().mockRejectedValue(failure);
    await expect(
      updateWorkItemFrom(transportWith(request), { base, operations }),
    ).rejects.toBe(failure);
    expect(request).toHaveBeenCalledOnce();
  });
});
