// What the buttons of the pop-up do. What needs a page of its own opens in the big window.
import { overWith } from '../../data/meetingsRepo';
import { onMyWay } from '../../data/plansRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { stopClock } from '../../data/remoteActions';
import { openInMain } from '../../platform/desktop';
import type { DeckCard } from '../../rules/deck';
import { MY_DAY } from '../../rules/myDay';
import { useTakeUp } from '../day/usePlanner';
import { useFeedback } from '../feedback';
import { useHabits } from '../Habits';
import { useAnswers } from '../mentor/useAnswers';
import type { Mentor } from '../mentor/useMentor';
import { answerMorning } from '../useMorning';

export function usePanelActions(m: Mentor, add: () => void) {
  const a = useAnswers(m, 'panel');
  const report = useFeedback((s) => s.report);
  const habits = useHabits(m.d.night);
  const takeUp = useTakeUp(m.d);
  /** The one button of what is on. A step first, then the whole. */
  const run = async (c: DeckCard): Promise<void> => {
    const task = c.kind === 'task' ? m.d.tasks.find((t) => t.id === c.id) : null;
    switch (c.act) {
      case 'done': {
        if (task) {
          const step = m.d.route.now?.id === task.id ? m.d.step : null;
          return step ? a.tickStep(step.id) : a.finish(task);
        }
        if (c.kind === 'date' || c.kind === 'movie') return openInMain(`/us/live/${c.id}`);
        const { undo, ...got } = await overWith(c.id);
        return report(got, { undo });
      }
      case 'start':
        return task ? a.start(task) : undefined;
      case 'goon':
        return takeUp(c.id);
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
        return add();
      case 'yes':
        return void (await (c.kind === 'forgot' ? answerMorning('forgot', m.d.day, true) : saveMyDay(MY_DAY)));
      case 'close':
      case null:
        return openInMain('/goodnight');
    }
  };
  return { ...a, run, takeUp };
}
export type PanelActions = ReturnType<typeof usePanelActions>;
