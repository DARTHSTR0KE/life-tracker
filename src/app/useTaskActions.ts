import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task } from '../data/db';
import { NOTHING } from '../data/outcome';
import { allToSomeday, allToToday, BoxFullError, completeTask, pauseFocus, placeTask, placeHasRoom, planTask, sortNote, startFocus, toggleStep, type BoxPlace, type PickUp, type Place } from '../data/tasksRepo';
import { useSettings } from '../data/hooks';
import { nextStart } from '../data/mentorRepo';
import { clockOf } from '../data/settings';
import { MENTOR } from '../rules/mentor';
import type { Quadrant } from '../rules/config';
import type { TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useBoxFull } from './BoxFull';
import { useFeedback } from './feedback';
import { celebrateTask } from './moments';
import { useWhenAsk } from './WhenSheet';
import { askWhy, forgetWhy } from './WhySlipped';
import { now } from '../data/base';

/** What you can do to a task from anywhere, with its reward, Undo and friendly messages. */
export function useTaskActions() {
  const v = useVocab();
  const navigate = useNavigate();
  const report = useFeedback((s) => s.report);
  const say = useFeedback((s) => s.say);
  const settings = useSettings();
  const { focusPaused } = settings;
  const clock = clockOf(settings);
  return useMemo(() => {
    const open = (id: string) => navigate(`/focus/${id}`);
    const full = (box: string) => say(`${fill(v.boxFull, { box })}. Finish or move one first, so it stays doable.`);
    /** Runs a move with Undo; a full box answers kindly and nothing moves. */
    const kindly = async (move: () => Promise<(() => Promise<void>) | void>): Promise<boolean> => {
      try {
        const undo = await move();
        if (undo) report(NOTHING, { undo });
        return true;
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
        full(v.boxes[e.quadrant - 1]);
        return false;
      }
    };
    /** Give it a day (and a time). One from before whose box is full: the usual question. */
    const plan = async (t: Pick<Task, 'id' | 'list'>, day: string | null, time: string | null, box?: Quadrant): Promise<void> => {
      try {
        const since = now().toISOString();
        const undo = await planTask(t.id, day, time, box);
        report(NOTHING, { undo: () => (forgetWhy(t.id), undo()) });
        void askWhy(t.id, since);
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
        useBoxFull.getState().show({ list: t.list, quadrant: e.quadrant, go: (q) => void plan(t, day, time, q) });
      }
    };
    return {
      plan,
      kindly,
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
      start: async (t: Pick<Task, 'id' | 'estimate_min'>) => {
        const paused = focusPaused?.taskId === t.id;
        const how = paused ? null : await nextStart(t.id);
        // It was too big last time: the smallest part comes first.
        if (how?.piece) return navigate(`/focus/${t.id}?v=big&piece=1`);
        await startFocus(t.id, paused ? focusPaused.leftMin : Math.min(how?.ten ? 10 : clock, Math.max(MENTOR.quick, t.estimate_min ?? clock)));
        open(t.id);
      },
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
        if (!(await placeHasRoom(list, place))) return full(v.boxes[{ matters: 1, quick: 3, week: 2 }[place] - 1]);
        useWhenAsk.getState().show({ title: note.text, start: place === 'week' ? 'open' : 'today', go });
      },
    };
  }, [navigate, report, say, clock, focusPaused, v]);
}
