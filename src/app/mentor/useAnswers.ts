// What the mentor's answers do, wherever they are tapped: on the pop-up, in the app and on the phone.
// Nothing here opens a page, except the few that have one (docs/FEATURE-ROUND-4.md § 7, § 8).
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { SAY } from '../../content/mentor';
import type { Task } from '../../data/db';
import { askLater, closeAsk, holdTask, nextStart, partDone, startOn, takeBreak } from '../../data/mentorRepo';
import { NOTHING } from '../../data/outcome';
import { startFocus } from '../../data/tasksRepo';
import { openInMain } from '../../platform/desktop';
import { finishAs, type Enough, type MTask } from '../../rules/mentor';
import type { Where } from '../../rules/popup';
import { isCallTask } from '../../rules/scene';
import { at12 } from '../../rules/clock12';
import { useFeedback } from '../feedback';
import { whenBack } from '../taskLabels';
import { useTaskActions } from '../useTaskActions';
import { useTakeUp } from '../day/usePlanner';
import { noteDoing, useRun } from './run';
import { sayLine } from './lines';
import { closeTalk, openTalk } from './talk';
import type { Mentor } from './useMentor';

/** "Ten minutes off", and "Ask in 5 min". */
export const REST = 10;
export const LATER = 5;

export function useAnswers(m: Mentor, where: Where) {
  const act = useTaskActions();
  const navigate = useNavigate();
  const { report, say } = useFeedback.getState();
  const takeUp = useTakeUp(m.d);
  const { length, asksLine } = useRun(m);
  return useMemo(() => {
    const go = (path: string) => (closeTalk(), where === 'panel' ? void openInMain(path) : navigate(path));
    /** A clock for it, so long. */
    const round = async (id: string, min: number, doing: string | null = null, enough?: Enough | null): Promise<void> => {
      closeTalk();
      noteDoing(await startFocus(id, min, enough), doing);
      await closeAsk();
    };
    /** Its smallest part first, or the finish line, when one of them comes before the clock. */
    const start = async (t: Pick<Task, 'id' | 'estimate_min'>): Promise<void> => {
      const page = await startOn(t, m.clock);
      if (!page) return closeTalk();
      if (page.startsWith('/plan/enough')) openTalk('enough', where, { id: t.id });
      else openTalk('way', where, { id: t.id, way: 'big', first: true });
    };
    const begin = async (t: MTask): Promise<void> => {
      const how = await nextStart(t.id);
      if (how.piece) return openTalk('way', where, { id: t.id, way: 'big', first: true });
      if (asksLine(t)) return openTalk('enough', where, { id: t.id });
      return round(t.id, how.ten ? Math.min(REST, length(t)) : length(t), null, null);
    };
    const enough = async (t: MTask, e: Enough): Promise<void> => round(t.id, (await nextStart(t.id)).ten ? REST : m.clock, null, e);
    const all = async (task: Task): Promise<void> => (closeTalk(), await closeAsk(), act.done(task));
    /** "It's done": all of it, today's part, or a last look first. */
    const finish = async (task: Task): Promise<void> => {
      const openSteps = m.d.steps.filter((s) => s.task_id === task.id && !s.done && !s.deleted_at).length;
      const how = finishAs(m.task(task), { enough: task.enough, openSteps, work: task.list === 'work' && !isCallTask(task.title) });
      if (how === 'last') return openTalk('last', where, { id: task.id });
      if (how === 'all') return all(task);
      closeTalk();
      await closeAsk();
      const undo = await partDone(task.id, m.nextDay(task.list));
      report(NOTHING, { undo, text: SAY.part[m.world] });
    };
    /** Another one instead; what is on waits for him. */
    const take = async (id: string): Promise<void> => {
      closeTalk();
      await closeAsk();
      await takeUp(id);
    };
    const hold = async (task: Task, at: Date, line: string): Promise<void> => {
      closeTalk();
      const undo = await holdTask(task.id, at, line);
      await closeAsk();
      report(NOTHING, { undo, text: `“${task.title}” is back ${whenBack(at, m.d.day)}` });
    };
    const rest = async (): Promise<void> => {
      closeTalk();
      const until = await takeBreak(REST);
      await closeAsk();
      say(`${sayLine(m.world, 'rest', until.toISOString())} I’ll ask again at ${at12(until)}.`);
    };
    const later = async (): Promise<void> => {
      closeTalk();
      if (m.d.focus) await askLater(m.d.focus.id, LATER);
    };
    return { ...act, go, round, start, begin, enough, all, finish, take, hold, rest, later };
  }, [act, navigate, report, say, takeUp, length, asksLine, m, where]);
}
export type Answers = ReturnType<typeof useAnswers>;
