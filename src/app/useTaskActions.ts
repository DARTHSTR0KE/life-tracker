import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task } from '../data/db';
import { NOTHING } from '../data/outcome';
import { allToSomeday, allToToday, pauseFocus, placeTask, planTask, sortNote, toggleStep, type BoxPlace, type PickUp, type Place } from '../data/tasksRepo';
import { useSettings } from '../data/hooks';
import { startOn } from '../data/mentorRepo';
import { clockOf } from '../data/settings';
import type { TaskList } from '../rules/tasks';
import { useFeedback } from './feedback';
import { finishTask, openAgain } from './moments';
import { useWhenAsk } from './WhenSheet';
import { askWhy, forgetWhy } from './WhySlipped';
import { now } from '../data/base';
import { dayKey, istClock } from '../rules/day';
import { minToHm } from '../rules/route';

/** What you can do to a task from anywhere, with its reward, Undo and friendly messages. */
export function useTaskActions() {
  const navigate = useNavigate();
  const report = useFeedback((s) => s.report);
  const clock = clockOf(useSettings());
  return useMemo(() => {
    const open = (id: string) => navigate(`/focus/${id}`);
    /** Runs a move with Undo. */
    const kindly = async (move: () => Promise<(() => Promise<void>) | void>): Promise<boolean> => {
      const undo = await move();
      if (undo) report(NOTHING, { undo });
      return true;
    };
    /** Give it a day (and a time). */
    const plan = async (t: Pick<Task, 'id'>, day: string | null, time: string | null): Promise<void> => {
      const since = now().toISOString();
      const undo = await planTask(t.id, day, time);
      report(NOTHING, { undo: () => (forgetWhy(t.id), undo()) });
      void askWhy(t.id, since);
    };
    return {
      plan,
      /** "In 30 minutes", in the evening: still tonight, also after midnight, so it never counts as moved. */
      soon: (t: Pick<Task, 'id'>) =>
        kindly(async () => {
          const at = new Date(Math.ceil((now().getTime() + 30 * 60_000) / 300_000) * 300_000);
          const c = istClock(at);
          return planTask(t.id, dayKey(at), minToHm(c.hour * 60 + c.minute), false);
        }),
      kindly,
      /** All of "From before" at once, with one Undo. */
      allFromBefore: async (to: 'today' | 'someday') => {
        const r = to === 'today' ? await allToToday() : await allToSomeday();
        if (r.moved) report(NOTHING, { undo: r.undo, text: `${r.moved} moved to ${to === 'today' ? 'today' : 'Someday'}.` });
      },
      done: finishTask,
      reopen: openAgain,
      tickStep: async (id: string) => report(await toggleStep(id)),
      /** Start (or go on with) the timer and open Focus. */
      start: async (t: Pick<Task, 'id' | 'estimate_min'>) => navigate((await startOn(t, clock)) ?? `/focus/${t.id}`),
      pause: (sessionId: string) => pauseFocus(sessionId),
      open,
      /** Move by when it is for. */
      place: async (id: string, place: Place) => {
        const since = now().toISOString();
        const moved = await kindly(async () => {
          const undo = await placeTask(id, place);
          return () => (forgetWhy(id), undo());
        });
        if (moved) void askWhy(id, since);
        return moved;
      },
      /** A note becomes a task, and says when you will pick it up. Someday needs no answer. `asked`: you say it in the next step. */
      sort: async (note: { id: string; text: string }, place: BoxPlace, list: TaskList, asked = false): Promise<void> => {
        const go = (plan?: PickUp) => void kindly(() => sortNote(note.id, place, list, plan));
        if (place === 'someday' || asked) return go();
        useWhenAsk.getState().show({ title: note.text, start: place === 'week' ? 'open' : 'today', go });
      },
    };
  }, [navigate, report, clock]);
}
