import { beforeEach, describe, expect, it, vi } from 'vitest';

// Android, with Health Connect mocked: no step records today (Samsung Health isn't writing them).
vi.mock('./native', () => ({ isAndroid: () => true }));
const samples = { value: [] as { value?: number; values?: { sum?: number } }[] };
vi.mock('@capgo/capacitor-health', () => ({
  Health: { queryAggregated: async () => ({ samples: samples.value }) },
}));
const readNow = vi.fn(async () => ({ steps: null as number | null, noRecords: true, error: null }));
vi.mock('@capacitor/core', () => ({ registerPlugin: () => ({ readNow }) }));

const { readTodaySteps } = await import('./health');
const T = new Date('2026-12-22T10:00:00+05:30');

describe('reading today’s steps', () => {
  beforeEach(() => readNow.mockClear());

  it('no step records today is "no records" (null), not 0', async () => {
    samples.value = [];
    const r = await readTodaySteps('2026-12-22', T);
    expect(r.steps).toBeNull();
    expect(r.noRecords).toBe(true);
  });

  it('a bucket of 0 with no records behind it is also "no records"', async () => {
    samples.value = [{ value: 0 }];
    const r = await readTodaySteps('2026-12-22', T);
    expect(r).toMatchObject({ steps: null, noRecords: true });
  });

  it('a real count is a reading', async () => {
    samples.value = [{ values: { sum: 4200 } }];
    const r = await readTodaySteps('2026-12-22', T);
    expect(r).toMatchObject({ steps: 4200, noRecords: false, error: null });
    expect(readNow).not.toHaveBeenCalled();
  });

  it('a real 0 (records that add up to 0) stays 0', async () => {
    samples.value = [{ value: 0 }];
    readNow.mockResolvedValueOnce({ steps: 0, noRecords: false, error: null });
    const r = await readTodaySteps('2026-12-22', T);
    expect(r).toMatchObject({ steps: 0, noRecords: false });
  });
});
