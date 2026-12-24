// The bars on "My day": waking and work on a line from six in the morning to six the next.
import { fitDay, mins, shift, until, type MyDay } from './myDay';

export type BarHandle = 'wake' | 'sleep' | 'start' | 'end';
/** Quarter hours: what a handle can be dragged to. */
export const BAR_STEP = 15;
const FROM = '06:00';
const DAY = 1440;
const LEAST_AWAKE = 60;

/** Where a time is on the bar, in minutes after six. */
export const barAt = (time: string): number => until(mins(FROM), mins(time));
export const handleTime = (my: MyDay, h: BarHandle): string => (h === 'wake' || h === 'sleep' ? my[h] : my.work[h]);

/** A handle dragged to `at` minutes after six. It stops at its neighbours; the others give way as with a typed time. */
export function moveHandle(my: MyDay, handle: BarHandle, at: number): MyDay {
  const p = { wake: barAt(my.wake), sleep: barAt(my.sleep), start: barAt(my.work.start), end: barAt(my.work.end) };
  // Who sleeps after six has no order on this bar: then only the edges stop a handle.
  const inOrder = p.wake < p.sleep;
  const [lo, hi] = !inOrder ? [0, DAY] : { wake: [0, p.sleep - LEAST_AWAKE], sleep: [p.wake + LEAST_AWAKE, DAY], start: [p.wake, p.end], end: [p.start, p.sleep] }[handle];
  const time = shift(FROM, Math.max(lo, Math.min(hi, DAY - BAR_STEP, Math.round(at / BAR_STEP) * BAR_STEP)));
  if (handle === 'wake' || handle === 'sleep') return fitDay({ ...my, [handle]: time }, handle);
  return fitDay({ ...my, work: { ...my.work, [handle]: time } }, 'work');
}
