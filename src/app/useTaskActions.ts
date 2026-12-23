import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task } from '../data/db';
import { NOTHING } from '../data/outcome';
import { allToSomeday, allToToday, BoxFullError, completeTask, pauseFocus, placeTask, planTask, sortNote, startFocus, toggleStep, type BoxPlace, type Place } from '../data/tasksRepo';
import { useSettings } from '../data/hooks';
import type { Quadrant } from '../rules/config';
import type { TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useBoxFull } from './BoxFull';
import { useFeedback } from './feedback';
import { celebrateTask } from './moments';

/** What you can do to a task from anywhere, with its reward, Undo and friendly messages. */
export function useTaskActions() {
  const v = useVocab();
  const navigate = useNavigate();
  const report = useFeedback((s) => s.report);
  const say = useFeedback((s) => s.say);
  const { focusMin, focusPaused } = useSettings();
  return useMemo(() => {
    const open = (id: string) => navigate(`/focus/${id}`);
    /** Runs a move with Undo; a full box answers kindly and nothing moves. */
    const kindly = async (move: () => Promise<() => Promise<void>>): Promise<boolean> => {
      try {
        report(NOTHING, { undo: await move() });
        return true;
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
        say(`${fill(v.boxFull, { box: v.boxes[e.quadrant - 1] })}. Finish or move one first, so it stays doable.`);
        return false;
      }
    };
    /** Give it a day (and a time). One from before whose box is full: the usual question. */
    const plan = async (t: Pick<Task, 'id' | 'list'>, day: string | null, time: string | null, box?: Quadrant): Promise<void> => {
      try {
        report(NOTHING, { undo: await planTask(t.id, day, time, box) });
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
        useBoxFull.getState().show({ list: t.list, quadrant: e.quadrant, go: (q) => void plan(t, day, time, q) });
      }
    };
    return {
      plan,
      /** All of "From before" at once, with one Undo. */
      allFromBefore: async (to: 'today' | 'someday') => {
        const r = to === 'today' ? await allToToday() : await allToSomeday();
        const stay = r.stayed ? `${r.stayed} ${r.stayed === 1 ? 'stays' : 'stay'} here: that box is full.` : '';
        if (r.moved) report(NOTHING, { undo: r.undo, text: [`${r.moved} moved to ${to === 'today' ? 'today' : 'Someday'}.`, stay].filter(Boolean).join(' ') });
        else if (stay) say(stay);
      },
      done: async (t: Pick<Task, 'id' | 'title'>) => {
        const out = await completeTask(t.id);
        report(out, { vars: { task: t.title } });
        void celebrateTask(t.id, t.title, out);
      },
      tickStep: async (id: string) => report(await toggleStep(id)),
      /** Start (or go on with) the timer and open Focus. */
      start: async (t: Pick<Task, 'id'>) => {
        await startFocus(t.id, focusPaused?.taskId === t.id ? focusPaused.leftMin : focusMin);
        open(t.id);
      },
      /** Start the timer and stay here (the laptop shows it on Today). */
      startHere: (t: Pick<Task, 'id'>) => startFocus(t.id, focusPaused?.taskId === t.id ? focusPaused.leftMin : focusMin),
      pause: (sessionId: string) => pauseFocus(sessionId),
      open,
      /** Move by when it is for. */
      place: (id: string, place: Place) => kindly(() => placeTask(id, place)),
      sort: (noteId: string, place: BoxPlace, list: TaskList) => kindly(() => sortNote(noteId, place, list)),
    };
  }, [navigate, report, say, focusMin, focusPaused, v]);
}
