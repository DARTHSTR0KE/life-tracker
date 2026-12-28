// The cards on Today, from everything the day knows (rules/deck.ts decides), and what their
// buttons do. The phone, the laptop and the pop-up use the same.
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { overWith } from '../data/meetingsRepo';
import type { Plan } from '../data/db';
import { useCurrentBook, useHabitDay, useSettings, useTargets } from '../data/hooks';
import { onMyWay } from '../data/plansRepo';
import { saveMyDay } from '../data/myDayRepo';
import { DEFAULT_SETTINGS, ruleOf } from '../data/settings';
import { taskPoints } from '../rules/tasks';
import { deckOf, inOrder, nextRows, readRow, type DeckCard, type NextThing } from '../rules/deck';
import { mins, MY_DAY, until } from '../rules/myDay';
import { planSpan, shortName } from '../rules/planTime';
import { minutesLeft } from '../rules/route';
import { titleOn } from '../rules/specialDays';
import { dayKey, dayStart, minuteOfDay } from '../rules/day';
import { turnNext } from '../scenes/ScenePlayer';
import { useFeedback } from './feedback';
import { useHabits } from './Habits';
import { useTaskActions } from './useTaskActions';
import { useTakeUp } from './day/usePlanner';
import { talkWords, useTalk } from './why/useTalk';
import { answerMorning, useMorning } from './useMorning';
import { stopClock } from '../data/remoteActions';
import type { Day } from './useDay';
import { at12, time12 } from '../rules/clock12';

const MIN = 60_000;
/** A walk is offered when it closes the gap: 100 steps a minute, 5 to 40 minutes. */
export const WALK = { min: 500, max: 4000 };

export function useDeck(d: Day) {
  const settings = useSettings();
  // After midnight his pages still count for the evening, as the button does.
  const habits = useHabitDay(d.evening);
  const targets = useTargets(d.evening);
  const book = useCurrentBook();
  const talk = useTalk(d);
  const morning = useMorning(d);
  return useMemo(() => {
    const now = d.now.getTime();
    const rule = ruleOf(settings);
    const { route, hours } = d;
    const at = (hm: string) => dayStart(d.day, rule).getTime() + (minuteOfDay(hm, d.from) - d.from) * MIN;
    const m = d.clockMin;
    const task = route.now;
    const atHome = d.off || until(mins(hours.work.end), m) < until(mins(hours.work.end), mins(hours.sleep));
    const missing = targets.steps - (habits?.steps ?? 0);
    const pages = habits?.pages_read ?? 0;
    const evening = atHome && m >= 17 * 60;
    const toRead = !!book && pages < targets.pages && !d.passed.has('read');
    const card = d.card?.phase === 'today' ? d.card.plan : null;
    const leaveAt = card && card.leave_at && !card.left_at ? planSpan(card, rule).leave : null;
    const next: NextThing[] = inOrder([
      ...(task ? [{ id: task.id, kind: 'task' as const, title: task.title, time: task.plan_day === d.day && task.plan_time && at(task.plan_time) > now ? task.plan_time : null }] : []),
      ...(card ? [{ id: card.id, kind: 'plan' as const, title: card.title, time: card.time }] : []),
      ...route.later.filter((s) => s.late || (s.time && minuteOfDay(s.time, d.from) > d.dayMin)),
      ...d.afterMidnight,
      ...route.whenever,
      ...(d.card?.phase === 'eve' ? [{ id: d.card.plan.id, kind: 'plan' as const, title: `Pack for ${shortName(d.card.plan)}`, time: null }] : []),
    ], d.from);
    // "One thing at a time": the next one shows after Done. Plans and events still do, they have a time.
    const ahead = d.helps.oneOnly ? next.filter((n) => n.kind !== 'task') : next;
    const cards = deckOf({
      now,
      clock: at12,
      running: d.running && task ? { id: task.id, title: task.title, from: Date.parse(d.running.started_at), planned: d.running.planned_min } : null,
      on: d.doing,
      timer: d.clock,
      morning,
      leave: card && leaveAt ? { id: card.id, title: card.title, at: leaveAt } : null,
      dateDay: d.dateDay && !d.dateDay.started_at ? { id: d.dateDay.id, title: titleOn(d.dateDay, d.day, d.partner) } : null,
      task: task
        ? {
            id: task.id,
            title: task.title,
            at: task.plan_day === d.day && task.plan_time ? at(task.plan_time) : null,
            min: task.estimate_min ?? minutesLeft(task, d.steps),
            steps: d.nowSteps.length ? { done: d.nowSteps.filter((s) => s.done).length, of: d.nowSteps.length, next: d.step?.title ?? null } : null,
            waits: d.waiting?.taskId === task.id ? { line: d.waiting.line ?? null } : null,
          }
        : null,
      next: ahead,
      pack: d.card?.phase === 'eve' && atHome ? { id: d.card.plan.id, title: `Pack for ${shortName(d.card.plan)}`, done: d.card.plan.bag?.filter((b) => b.done).length ?? 0, of: d.card.plan.bag?.length ?? 0 } : null,
      // DEFAULT_SETTINGS itself: his settings are still being read.
      askHours: settings.myDay === null && settings !== DEFAULT_SETTINGS ? `${time12(MY_DAY.wake)} to ${time12(MY_DAY.sleep)}` : null,
      unplanned: d.unplanned,
      talk: talk?.on ? talkWords(talk) : null,
      walk: evening && !d.wrapUp && !d.passed.has('walk') && missing >= WALK.min && missing <= WALK.max ? missing : null,
      read: toRead && book && (d.wrapUp || (evening && pages > 0)) ? { title: book.title, done: pages, of: targets.pages } : null,
      late: d.wrapUp || !!d.night,
      allDone: route.done.length > 0 && route.left === 0,
      said: settings.goodnightDay === d.evening,
      // After midnight the evening before still counts.
      doneToday: d.night ? d.tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, rule) >= d.evening).length : route.done.length,
      hour: Math.floor(m / 60),
    });
    return { cards, rows: nextRows(toRead && (evening || d.wrapUp) && settings.goodnightDay !== d.evening ? [...ahead, readRow(pages, targets.pages)] : ahead, cards[0].id) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, settings, habits, book, talk, morning]);
}

/** The task whose clock runs is the one on the card. */
export const isRunning = (d: Day, c: DeckCard): boolean => c.kind === 'task' && d.running?.task_id === c.id;

/** What the button of a card does; `open` is a tap on the card itself. */
export function useDeckActions(d: Day, sheets: { openTask: (id: string) => void; openPlan: (p: { id: string }) => void; openEvent: (id: string) => void; add: () => void }) {
  const act = useTaskActions();
  const navigate = useNavigate();
  const report = useFeedback((s) => s.report);
  const { addPages } = useHabits(d.night);
  const takeUp = useTakeUp(d);
  const pass = async (id: string) => {
    const { undo, ...got } = await overWith(id);
    report(got, { undo });
  };
  /** True when the card is finished and flies off. */
  const run = (c: DeckCard): boolean => {
    const task = c.kind === 'task' ? d.tasks.find((t) => t.id === c.id) : null;
    switch (c.act) {
      case 'done':
        if (c.kind === 'date' || c.kind === 'movie') {
          navigate(`/us/live/${c.id}`);
          return false;
        }
        turnNext();
        void (task ? act.done(task) : pass(c.id));
        return true;
      case 'start':
        if (task) void act.start(task);
        return false;
      case 'goon':
        void takeUp(c.id);
        return false;
      case 'leave':
        turnNext();
        void onMyWay(c.id);
        return true;
      case 'live':
        navigate(`/us/live/${c.id}?start=1`);
        return false;
      case 'pages':
        void addPages(5);
        return false;
      case 'plan':
        navigate('/plan');
        return false;
      case 'talk':
        navigate('/why');
        return false;
      case 'stop':
        if (d.clock) void stopClock(d.clock).then((page) => page && navigate(page));
        return true;
      case 'say':
        void answerMorning(c.kind as 'forgot' | 'slip', d.day, false).then((page) => page && navigate(page));
        return false;
      case 'ideas':
        navigate('/shelf/find');
        return false;
      case 'add':
        sheets.add();
        return false;
      case 'yes':
        if (c.kind === 'forgot') void answerMorning('forgot', d.day, true);
        else void saveMyDay(MY_DAY);
        return true;
      case 'close':
      case null:
        navigate('/goodnight');
        return false;
    }
  };
  const open = (c: DeckCard): void => {
    if (c.kind === 'task') {
      if (d.running?.task_id === c.id || d.settings.focusPaused?.taskId === c.id) act.open(c.id);
      else sheets.openTask(c.id);
    } else if (c.kind === 'plan') sheets.openPlan(c as unknown as Plan);
    else if (c.kind === 'event') sheets.openEvent(c.id);
    else if (c.kind === 'lunch' || c.kind === 'hours') navigate('/me/settings/day');
    else if (c.kind === 'clock') {
      const { k, id } = d.clock ?? { k: 'walk', id: '' };
      if (k === 'game') navigate(`/shelf/game/${id}`);
      else if (k === 'read') navigate(`/focus/book/${id}`);
      else if (k === 'walk') navigate('/me/time');
      else if (d.plans.some((p) => p.id === id)) navigate(`/us/plan/${id}`);
      else if (id) navigate(`/us/live/${id}`);
    } else if (c.kind === 'forgot' || c.kind === 'slip') void answerMorning(c.kind, d.day, false).then((page) => page && navigate(page));
    else if (c.kind === 'walk') navigate('/me/time');
    else if (c.kind === 'read') navigate('/shelf?tab=books');
    else run(c);
  };
  const pointsOf = (c: DeckCard): number | undefined => {
    const t = c.kind === 'task' ? d.tasks.find((x) => x.id === c.id) : null;
    return t ? taskPoints(t) : undefined;
  };
  return { run, open, pointsOf };
}
