import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HealthStatus, StepsReading } from './health';
import { createStepsReader, type StepsReaderDeps } from './stepsReader';

const T = new Date('2026-12-22T10:00:00+05:30');
const reading = (steps: number | null, noRecords = false): StepsReading => ({ steps, noRecords, start: '', end: '', error: null });

function deps(over: Partial<StepsReaderDeps<string>> = {}): StepsReaderDeps<string> {
  return {
    now: () => T,
    status: async (): Promise<HealthStatus> => ({ kind: 'granted', background: true }),
    rolloverMin: async () => 0,
    day: async () => '2026-12-22',
    night: async () => null,
    schedule: async () => {},
    background: async () => null,
    read: async () => reading(4200),
    apply: vi.fn(async () => 'applied'),
    report: () => {},
    record: vi.fn(),
    ...over,
  };
}

describe('steps reader', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('a stuck Health Connect call gives up after a time limit, so later reads still run', async () => {
    let calls = 0;
    const d = deps({
      status: () => {
        calls++;
        // The first call never answers (a sleeping provider); later ones do.
        return calls === 1 ? new Promise<HealthStatus>(() => {}) : Promise.resolve({ kind: 'granted', background: true });
      },
    });
    const r = createStepsReader(d);
    const first = r.read(true);
    await vi.advanceTimersByTimeAsync(60_000);
    await first;
    await r.read(true);
    expect(calls).toBe(2);
    expect(d.apply).toHaveBeenCalledWith(4200, T, '2026-12-22');
  });

  it('"no step records" is not a reading of 0: nothing is applied and the next read is not put off', async () => {
    const d = deps({ read: async () => reading(null, true) });
    const r = createStepsReader(d);
    await r.read(true);
    expect(d.apply).not.toHaveBeenCalled();
    expect(r.lastRead).toBeNull();
    expect(d.record).toHaveBeenCalledWith(T, 'granted', reading(null, true));
  });

  it('after midnight it also reads what was walked just before it, for the day it was walked on', async () => {
    const d = deps({ day: async () => '2026-12-23', night: async () => '2026-12-22', read: async (day) => reading(day === '2026-12-22' ? 9100 : 40) });
    await createStepsReader(d).read(true);
    expect(vi.mocked(d.apply).mock.calls).toEqual([[9100, T, '2026-12-22'], [40, T, '2026-12-23']]);
  });
});
