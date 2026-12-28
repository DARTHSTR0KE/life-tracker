import { expect, it } from 'vitest';
import { readTucked, toTuck, type TuckTask } from './tuck';

const today = '2026-12-22';
const t = (id: string, p: Partial<TuckTask> = {}): TuckTask => ({ id, list: 'work', quadrant: 3, status: 'open', due_date: null, completed_at: null, plan_day: '2026-12-16', created_at: '2026-12-10T06:00:00Z', updated_at: '2026-12-16T06:00:00Z', sort_order: 1, ...p });

it('five days in From before without a touch: to Someday', () => {
  expect(toTuck([t('a'), t('five', { plan_day: '2026-12-17' }), t('week', { quadrant: 2 }), t('no day', { plan_day: null })], today).map((x) => x.id)).toEqual(['a', 'week', 'no day']);
});
it('not when he touched it, starred it, or something hangs on it', () => {
  const kept = [t('touched', { updated_at: '2026-12-18T06:00:00Z' }), t('star', { quadrant: 1 }), t('due', { due_date: '2026-12-16' }), t('held', { hold_at: '2026-12-16T06:00:00Z' }), t('event', { calendar_event: 'x' }), t('done', { status: 'done' }), t('gone', { deleted_at: 'x' }), t('today', { plan_day: today })];
  expect(toTuck(kept, today)).toEqual([]);
});
it('what is kept reads back, anything else is nothing', () => {
  expect(readTucked(JSON.stringify({ tasks: [{ id: 'a', q: 3, day: null, time: null }] }))?.tasks).toHaveLength(1);
  expect([readTucked(null), readTucked('x'), readTucked('{}')]).toEqual([null, null, null]);
});
