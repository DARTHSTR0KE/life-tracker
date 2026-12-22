import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task } from '../data/db';
import { NOTHING } from '../data/outcome';
import { BoxFullError, completeTask, pauseFocus, placeTask, sortNote, startFocus, toggleStep, type Place } from '../data/tasksRepo';
import { useSettings } from '../data/hooks';
import type { TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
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
    return {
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
      sort: (noteId: string, place: Exclude<Place, 'tomorrow'>, list: TaskList) => kindly(() => sortNote(noteId, place, list)),
    };
  }, [navigate, report, say, focusMin, focusPaused, v]);
}
