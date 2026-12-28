// The picture of this moment (rules/scene.ts decides), for Today, the laptop and the pop-up.
import { useLiveQuery } from 'dexie-react-hooks';
import { create } from 'zustand';
import { db } from '../data/db';
import { useHabitDay, useLastPagesAt, useRunningSession, useSpecialDays, useTargets } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { pictureNow, type Picture } from '../rules/scene';
import { clockScene } from '../rules/remote';
import { soloOf } from '../rules/onlyMine';
import { useHidden } from '../data/onlyMine';
import type { Day } from './useDay';

/** Push-ups or the plank are open just now. */
export const useExercising = create<{ on: boolean }>()(() => ({ on: false }));

/** What he did last at home: a game or a book. */
export function useLastFun(): 'game' | 'read' | null {
  return useLiveQuery(
    async () => {
      const newest = (rows: { updated_at: string }[]) => rows.reduce((a, r) => (r.updated_at > a ? r.updated_at : a), '');
      const [g, r] = await Promise.all([db.game_sessions.filter((s) => !s.deleted_at).toArray(), db.reading_logs.filter((l) => !l.deleted_at && l.pages > 0).toArray()]);
      const [game, read] = [newest(g), newest(r)];
      return !game && !read ? null : game > read ? 'game' : 'read';
    },
    [],
    null,
  );
}

export function usePictureNow(d: Day): Picture {
  const { settings: s } = d;
  const specialDays = useSpecialDays();
  const lastPagesAt = useLastPagesAt(d.day);
  const game = useRunningSession();
  const habits = useHabitDay(d.day);
  const targets = useTargets(d.day);
  const lastFun = useLastFun();
  const exercising = useExercising((x) => x.on);
  const hidden = useHidden();
  const p = pictureNow({
    now: d.now,
    rolloverMin: ruleOf(s),
    specialDays,
    goodnightDay: s.goodnightDay,
    quiet: s.quietHours,
    myDay: s.myDay,
    plans: [...d.plans, ...d.calendar],
    partner: d.partner,
    focusOn: d.focus ? d.focus.title : null,
    gameRunning: !!game,
    onClock: clockScene(d.clock, d.plans, d.partner)?.picture ?? null,
    lastPagesAt,
    exercising,
    unplanned: d.unplanned,
    lunch: d.lunch,
    allDone: d.route.done.length > 0 && d.route.left === 0,
    stepsMissing: (habits?.steps ?? 0) < targets.steps,
    lastFun,
  });
  return hidden ? soloOf(p) : p;
}
