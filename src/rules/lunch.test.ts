import { expect, it } from 'vitest';
import { lunches, lunchFact, lunchOn } from './lunch';

it('the usual one, moved or longer for one day, or off', () => {
  expect(lunchOn('13:30', null)).toEqual({ at: '13:30', min: 45 });
  expect(lunchOn('13:30', '14:15/60')).toEqual({ at: '14:15', min: 60 });
  expect(lunchOn('13:30', 'off')).toBeNull();
  expect(lunchOn(null, null)).toBeNull();
  expect(lunchOn(null, '12:00/30')).toEqual({ at: '12:00', min: 30 });
  expect(lunchOn('13:30', 'something')).toEqual({ at: '13:30', min: 45 });
  const on = lunches('13:30', { '2026-12-22': lunchFact({ at: '12:00', min: 30 }), '2026-12-23': lunchFact(null) });
  expect([on('2026-12-22'), on('2026-12-23'), on('2026-12-24')]).toEqual([{ at: '12:00', min: 30 }, null, { at: '13:30', min: 45 }]);
});
