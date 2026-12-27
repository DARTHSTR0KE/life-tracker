// Starting the short clock, and what he does in this round ("Only: the first line"). The clock itself
// is the open focus session, as everywhere.
import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { closeAsk, nextStart, setAside } from '../../data/mentorRepo';
import { NOTHING } from '../../data/outcome';
import { planTask, startFocus, BoxFullError } from '../../data/tasksRepo';
import { MENTOR, real, settle, type Enough, type Lead, type MTask } from '../../rules/mentor';
import { TRY } from '../../rules/tries';
import { count } from '../../rules/words';
import { useFeedback } from '../feedback';
import { useWhen } from '../useWhen';
import { isForToday } from '../../rules/mentorDay';
import type { Mentor } from './useMentor';

const KEY = 'lt-doing';
/** Kept on this device only: a word under the title, nothing depends on it. */
export function noteDoing(session: string, text: string | null): void {
  try {
    if (text) localStorage.setItem(KEY, JSON.stringify({ session, text }));
    else localStorage.removeItem(KEY);
  } catch {
    /* fine: the line is only a reminder */
  }
}
export function doingOf(session: string | undefined): string | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { session: string; text: string } | null;
    return d && d.session === session ? d.text : null;
  } catch {
    return null;
  }
}

export interface Go {
  doing?: string | null;
  enough?: Enough | null;
}
export function useRun(m: Mentor) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const when = useWhen();
  const report = useFeedback((s) => s.report);
  return useMemo(() => {
    const start = async (id: string, min: number, o: Go = {}): Promise<void> => {
      await closeAsk();
      noteDoing(await startFocus(id, min, o.enough), o.doing ?? null);
      navigate(`/focus/${id}`, { replace: pathname.startsWith('/focus') });
    };
    const { start: first, enoughOver } = m.d.helps;
    const length = (t: MTask) => Math.min(m.clock, first === TRY.ten ? first : Infinity, Math.max(MENTOR.quick, t.est));
    /** "What is enough?": for what is longer than one round, or than half an hour while he tries that. */
    const asksLine = (t: MTask) => real(t, m.past) > Math.min(m.clock, enoughOver ?? Infinity);
    /** He said yes to one: the smallest part first, the finish line first, or off it goes. */
    const begin = async (t: MTask): Promise<void> => {
      await closeAsk();
      const how = await nextStart(t.id);
      if (how.piece) return navigate(`/focus/${t.id}?v=big&piece=1`);
      if (asksLine(t)) return navigate(`/plan/enough?task=${t.id}`);
      return start(t.id, how.ten ? Math.min(10, length(t)) : length(t), { enough: null });
    };
    /** After the finish line. */
    const beginWith = async (t: MTask, enough: Enough): Promise<void> => start(t.id, (await nextStart(t.id)).ten ? 10 : m.clock, { enough });

    /** The morning is settled: free times today for what was chosen, the rest is on tomorrow. */
    const settleDay = async (l: Lead): Promise<void> => {
      const of = (id: string) => m.d.tasks.find((t) => t.id === id)!;
      const s = settle(l, (id) => ({ today: isForToday({ ...of(id), due_date: null, wait: null }, m.d.day), time: of(id).plan_day === m.d.day && !!of(id).plan_time }));
      const free = s.today.filter((t) => !(of(t.id).plan_day === m.d.day && of(t.id).plan_time));
      const times = when.gaps(m.d.day, free.map((t) => real(t, m.past)));
      for (const [i, t] of free.entries())
        try {
          await planTask(t.id, m.d.day, times[i]);
        } catch (e) {
          // Its box is full today: it stays where it was.
          if (!(e instanceof BoxFullError)) throw e;
        }
      if (!s.later.length) return;
      const undos = [await setAside(s.later.filter((t) => t.kind === 'work').map((t) => t.id), m.nextDay('work')), await setAside(s.later.filter((t) => t.kind !== 'work').map((t) => t.id), m.nextDay('personal'))];
      report(NOTHING, { text: `${count(s.later.length, 'thing is', 'things are')} on tomorrow now`, undo: async () => void (await Promise.all(undos.map((u) => u()))) });
    };
    return { start, begin, beginWith, settleDay, length, asksLine };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, when, pathname, navigate, report]);
}
export type Run = ReturnType<typeof useRun>;
