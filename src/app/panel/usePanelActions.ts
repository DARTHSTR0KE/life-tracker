// What the buttons of the pop-up do. What needs a page of its own opens in the big window.
import { closeAsk, notToday, partDone, startOn, takeBreak } from '../../data/mentorRepo';
import type { Task } from '../../data/db';
import { NOTHING } from '../../data/outcome';
import { overWith } from '../../data/meetingsRepo';
import { onMyWay } from '../../data/plansRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { stopClock } from '../../data/remoteActions';
import { startFocus } from '../../data/tasksRepo';
import { GETTING_IN, SAY } from '../../content/mentor';
import { openInMain } from '../../platform/desktop';
import type { DeckCard } from '../../rules/deck';
import { finishAs, MENTOR } from '../../rules/mentor';
import { MY_DAY } from '../../rules/myDay';
import { isCallTask } from '../../rules/scene';
import { useFeedback } from '../feedback';
import { useHabits } from '../Habits';
import { answerMorning } from '../useMorning';
import { noteDoing } from '../mentor/run';
import type { Mentor } from '../mentor/useMentor';
import { useTaskActions } from '../useTaskActions';
import type { CardAct } from './card';

export function usePanelActions(m: Mentor, jot: () => void) {
  const act = useTaskActions();
  const report = useFeedback((s) => s.report);
  const habits = useHabits(m.d.night);
  const start = async (t: Pick<Task, 'id' | 'estimate_min'>): Promise<void> => {
    const page = await startOn(t, m.clock);
    if (page) await openInMain(page);
  };
  const round = async (id: string, min: number, doing: string | null = null): Promise<void> => {
    noteDoing(await startFocus(id, min), doing);
    await closeAsk();
  };
  /** "It's done": all of it, today's part, or a last look first (rules/mentor.ts `finishAs`). */
  const finish = async (task: Task): Promise<void> => {
    const openSteps = m.d.steps.filter((s) => s.task_id === task.id && !s.done && !s.deleted_at).length;
    const how = finishAs(m.task(task), { enough: task.enough, openSteps, work: task.list === 'work' && !isCallTask(task.title) });
    if (how === 'last') return openInMain(`/focus/${task.id}?v=last`);
    await closeAsk();
    if (how === 'all') return act.done(task);
    const undo = await partDone(task.id, m.nextDay(task.list));
    report(NOTHING, { undo, text: SAY.part[m.world] });
  };
  /** The one button of what is on. A step first, then the whole. */
  const run = async (c: DeckCard): Promise<void> => {
    const task = c.kind === 'task' ? m.d.tasks.find((t) => t.id === c.id) : null;
    switch (c.act) {
      case 'done': {
        if (task) {
          const step = m.d.route.now?.id === task.id ? m.d.step : null;
          return step ? act.tickStep(step.id) : finish(task);
        }
        if (c.kind === 'date' || c.kind === 'movie') return openInMain(`/us/live/${c.id}`);
        const { undo, ...got } = await overWith(c.id);
        return report(got, { undo });
      }
      case 'start':
        return task ? start(task) : undefined;
      case 'leave':
        return onMyWay(c.id);
      case 'live':
        return openInMain(`/us/live/${c.id}?start=1`);
      case 'pages':
        return habits.addPages(5);
      case 'plan':
        return openInMain('/plan');
      case 'talk':
        return openInMain('/why');
      case 'stop': {
        const page = m.d.clock && (await stopClock(m.d.clock));
        return page ? openInMain(page) : undefined;
      }
      // What slipped is asked in the big window, from its own card.
      case 'say': {
        const page = c.kind === 'forgot' ? await answerMorning('forgot', m.d.day, false) : '/';
        return page ? openInMain(page) : undefined;
      }
      case 'ideas':
        return openInMain('/shelf/find');
      case 'add':
        return jot();
      case 'yes':
        return void (await (c.kind === 'forgot' ? answerMorning('forgot', m.d.day, true) : saveMyDay(MY_DAY)));
      case 'close':
      case null:
        return openInMain('/goodnight');
    }
  };
  /** An answer to the mentor. */
  const answer = async (a: CardAct, id: string | null): Promise<void> => {
    const task = id ? m.d.tasks.find((t) => t.id === id) : null;
    switch (a) {
      case 'break':
        await takeBreak(10);
        return closeAsk();
      case 'good':
        return task ? round(task.id, m.clock) : closeAsk();
      case 'two':
        return task ? round(task.id, MENTOR.quick, GETTING_IN) : closeAsk();
      case 'stuck':
        return openInMain(`/focus/${id}?v=stuck`);
      case 'came':
      case 'later':
        return openInMain(`/focus/${id}?v=came`);
      case 'done':
        return task ? finish(task) : closeAsk();
      case 'show':
        await closeAsk();
        return openInMain('/fits');
      case 'notToday':
        return notToday();
    }
  };
  return { ...act, start, round, finish, run, answer, report };
}
export type PanelActions = ReturnType<typeof usePanelActions>;
