// What the watch gets to be a remote with (rules/remote.ts puts it together).
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { db } from '../data/db';
import { factOf } from '../data/factsRepo';
import { SEEN } from '../data/remoteActions';
import { useCalendarEvents, useCurrentBook, useGames, useHabitDay, usePlans, useSpecialDays, useTargets } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { outingOf, ruleOf, workOf } from '../data/settings';
import { busyOn } from '../rules/busy';
import { addDays, dayKey } from '../rules/day';
import { dayOff } from '../rules/planTime';
import { buildRemote, usualOf, type RemotePart } from '../rules/remote';
import { onDate } from '../rules/specialDays';
import { useDay } from './useDay';
import { useLastFun } from './usePictureNow';
import { useBusy } from './useWhen';

/** A game he played this recently is one of those the bezel picks from. */
const PLAYED_DAYS = 14;
/** How long he usually reads or walks, until something else is known. */
const USUAL = { read: 30, walk: 30 } as const;
const NO_ONE: string[] = [];
const NONE: { game_id: string; started_at: string; minutes: number | null }[] = [];

/** Made only when somebody wants it (useSnapshot.ts). */
export function useRemote(): () => RemotePart {
  const d = useDay();
  const on = useBusy(d);
  const plans = usePlans();
  const specialDays = useSpecialDays();
  const events = useCalendarEvents();
  const games = useGames();
  const book = useCurrentBook();
  const targets = useTargets(d.evening);
  const row = useHabitDay(d.evening);
  const lastFun = useLastFun();
  const plain = useHidden();
  const ups = useLiveQuery(async () => Number(await factOf(d.evening, 'pushups')) || 0, [d.evening], 0);
  const got = useLiveQuery(async () => ((await db.meta.get(SEEN))?.value ?? NO_ONE) as string[], [], NO_ONE);
  const played = useLiveQuery(async () => (await db.game_sessions.filter((s) => !s.deleted_at).toArray()).sort((a, b) => a.started_at.localeCompare(b.started_at)), [], NONE);
  return useCallback(() => {
    const { settings } = d;
    const now = d.now.getTime();
    const rule = ruleOf(settings);
    const last = new Map(played.map((s) => [s.game_id, s.started_at]));
    const going = games.filter((g) => g.status === 'playing').sort((a, b) => (last.get(b.id) ?? '').localeCompare(last.get(a.id) ?? ''));
    const since = addDays(d.day, -PLAYED_DAYS);
    const lately = going.filter((g) => last.has(g.id) && dayKey(last.get(g.id)!, rule) >= since);
    const days = [d.day, addDays(d.day, 1), addDays(d.day, 2)];
    const walk = outingOf(settings, now);
    return buildRemote({
      now, day: d.day, evening: d.evening, rule, my: d.hours, hasHours: !!settings.myDay, work: workOf(settings), goodnightDay: settings.goodnightDay, lunch: settings.myDay ? settings.lunch : null,
      partner: d.partner, plain, tasks: d.tasks, steps: d.steps, first: d.route.now?.id ?? null, plans, specialDays, events, hideTitles: settings.calendar.hideTitles,
      busy: (day) => busyOn(on, day),
      away: new Set(days.filter((day) => onDate(specialDays, day).some((x) => x.kind === 'date_day') || !!dayOff(plans, Date.parse(`${day}T12:00:00+05:30`), rule))),
      games: lately.length > 1 ? lately : going.slice(0, 1),
      book: book ?? null,
      goal: { ups: settings.pushupsADay, plank: settings.plankS, pages: targets.pages },
      have: { ups, pages: row?.pages_read ?? 0 },
      usual: { game: usualOf(played.map((s) => s.minutes ?? 0), settings.playMin || 60), ...USUAL },
      clock: d.clock,
      putOff: d.tasks.some((t) => t.status === 'open' && !!t.hold_at && dayKey(t.hold_at, rule) === d.day),
      open: !(row?.pushups_done && row.plank_done),
      walking: walk?.k === 'walk' ? walk.ends : null,
      lastFun,
      got,
    });
  }, [d, on, plans, specialDays, events, games, book, targets, row, lastFun, plain, ups, played, got]);
}
