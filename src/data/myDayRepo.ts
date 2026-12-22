// Saving "My day" and when a new day starts. Both touch what "today" means, so they only change here.
import { changeRollover } from '../rules/day';
import type { MyDay } from '../rules/myDay';
import { getSettings, now, updateSettings } from './base';
import { db } from './db';
import { ruleOf, type Settings } from './settings';

/** Never: the same time twice is no window at all (panel.ts inClockWindow). */
const NEVER = { start: '00:00', end: '00:00' };
/** What reminders and older versions of the app read. */
const windows = (my: MyDay, quietAsleep: boolean): Pick<Settings, 'quietHours' | 'workHours'> => ({ quietHours: quietAsleep ? { start: my.sleep, end: my.wake } : NEVER, workHours: my.work });

const dayStartPatch = (s: Settings, min: number): Pick<Settings, 'rolloverMin' | 'rolloverPast'> => {
  const rule = changeRollover(ruleOf(s), min, now().getTime());
  return typeof rule === 'number' ? { rolloverMin: rule, rolloverPast: [] } : { rolloverMin: rule.min, rolloverPast: [...rule.past] };
};

/** One read and one write, so quick changes never overwrite each other. */
const change = (patch: (s: Settings) => Partial<Settings>) =>
  db.transaction('rw', [db.profiles], async () => {
    const s = await getSettings();
    await updateSettings(patch(s));
  });

/** His hours, and with them quiet hours and work hours. `dayStart`: when a new day starts (minutes). */
export const saveMyDay = (my: MyDay, dayStart?: number) => change((s) => ({ myDay: my, ...windows(my, s.quietAsleep), ...(dayStart === undefined ? {} : dayStartPatch(s, dayStart)) }));

/** When a new day starts, from the next day on. Nothing already done moves (rules/day.ts changeRollover). */
export const changeDayStart = (min: number) => change((s) => dayStartPatch(s, min));

export const setQuietAsleep = (on: boolean) => change((s) => ({ quietAsleep: on, quietHours: on ? { start: s.myDay?.sleep ?? '22:30', end: s.myDay?.wake ?? '07:30' } : NEVER }));
