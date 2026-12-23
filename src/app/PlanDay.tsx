import { useState } from 'react';
import { Bar, Btn, cx, Tick } from '../components/kit';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { BoxFullError, planTask } from '../data/tasksRepo';
import { useNotes } from '../data/hooks';
import { aboutTime, hmToMin, lengthLabel, minutesLeft, suggestTimes, taskView, todayTasks } from '../rules/route';
import { orderedSteps } from '../rules/steps';
import type { Task } from '../data/db';
import { isLeftover, leftoverSince } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { SortCard } from './SortCard';
import { useDay, type Day } from './useDay';
import { beforeLabel, dueLabel } from './taskLabels';
import css from './planDay.module.css';
import { workOf } from '../data/settings';
import { until } from '../rules/myDay';

const KEY = 'lt-planned-day';
/** Pick up to this many. */
const PICKS = 3;
const NOON = 14 * 60;
/** The first hours after waking up. */
const MORNING = 5 * 60;

const planned = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const markPlanned = (day: string) => {
  try {
    localStorage.setItem(KEY, day);
  } catch {
    /* fine: it may be offered again */
  }
};
/** Offered once each morning, and only when there is something to plan. */
export const offerPlan = (d: Day): boolean => planned() !== d.day && (d.settings.myDay ? until(hmToMin(d.hours.wake), d.clockMin) < MORNING : d.clockMin >= 5 * 60 && d.clockMin < NOON) && d.tasks.some((t) => t.status === 'open');

/** The three steps: sort what is new, pick what matters, give it a time. */
export function usePlanDay(onDone: () => void) {
  const d = useDay();
  const v = useVocab();
  const say = useFeedback((s) => s.say);
  const notes = useNotes();
  // Notes load a moment later: once there were any, sorting them is the first of three steps.
  const [startedWithNotes, setStarted] = useState(false);
  if (notes.length > 0 && !startedWithNotes) setStarted(true);
  const [step, setStep] = useState<1 | 2 | 3 | null>(null);
  const at = step ?? (notes.length ? 1 : 2);
  const today = todayTasks(d.tasks, d.day);
  const week = d.tasks.filter((t) => t.status === 'open' && taskView(t, d.day) === 'week' && t.quadrant === 2 && !t.plan_day);
  // From before comes last: picking one is planning it for today.
  const choices = [...today, ...week, ...d.before];
  const [picks, setPicks] = useState<string[]>([]);
  const chosen = picks.map((id) => choices.find((t) => t.id === id)).filter((t): t is Task => !!t);
  const mins = chosen.map((t) => minutesLeft(t, d.steps));
  const total = mins.reduce<number>((n, m) => n + (m ?? 0), 0);
  const [times, setTimes] = useState<(string | null)[]>([]);

  const suggest = () => {
    const busy = [...d.route.later.filter((s) => !picks.includes(s.id)).map((s) => ({ time: s.time!, minutes: s.task ? minutesLeft(s.task, d.steps) : null }))];
    setTimes(suggestTimes(mins, busy, workOf(d.settings), d.clockMin, d));
    setStep(3);
  };
  const finish = async () => {
    for (const [i, t] of chosen.entries())
      try {
        await planTask(t.id, d.day, times[i] ?? null);
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
        say(`${fill(v.boxFull, { box: v.boxes[e.quadrant - 1] })}, so “${t.title}” stays in From before.`);
      }
    markPlanned(d.day);
    onDone();
  };
  const skip = () => {
    markPlanned(d.day);
    onDone();
  };
  const toggle = (id: string) => setPicks(picks.includes(id) ? picks.filter((x) => x !== id) : picks.length < PICKS ? [...picks, id] : picks);
  const detail = (t: Task) => {
    const n = orderedSteps(d.steps, t.id).filter((s) => !s.done).length;
    const m = minutesLeft(t, d.steps);
    return [isLeftover(t, d.day) ? dueLabel(leftoverSince(t, d.day), d.day) : '', lengthLabel(m), n ? `in ${n} ${n === 1 ? 'step' : 'steps'}` : '', t.due_date && t.due_date > d.day ? beforeLabel(t.due_date, d.day).replace(/^B/, 'b') : ''].filter(Boolean).join(', ');
  };
  const steps = startedWithNotes || at === 1 ? 3 : 2;
  return {
    d,
    at,
    skip,
    title: at === 1 ? 'Anything new?' : at === 2 ? 'What matters today?' : 'When?',
    sub: at === 1 ? 'Notes you left yourself. One tap each.' : at === 2 ? 'Pick up to three. The rest can wait.' : 'A free gap for each. Change any of them.',
    label: `Step ${steps === 3 ? at : at - 1} of ${steps}`,
    body:
      at === 1 ? (
        <SortCard asked onEmpty={() => setStep(2)} />
      ) : at === 2 ? (
        <>
          <ul className={css.list}>
            {choices.map((t) => {
              const on = picks.includes(t.id);
              return (
                <li key={t.id} className={cx(ui.small, css.pick, on && css.picked)}>
                  <Tick done={on} label={t.title} onChange={() => toggle(t.id)} disabled={!on && picks.length >= PICKS} />
                  <span className={ui.grow}>
                    <span className={css.name}>{t.title}</span>
                    <span className={css.detail}>{detail(t)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {choices.length === 0 && <p className={ui.muted}>Nothing on the list yet. A free day is allowed.</p>}
        </>
      ) : (
        <ul className={css.list}>
          {chosen.map((t, i) => (
            <li key={t.id} className={cx(ui.small, css.pick, css.picked)}>
              <span className={ui.grow}>
                <span className={css.name}>{t.title}</span>
                <span className={css.detail}>{detail(t)}</span>
              </span>
              <input type="time" className={css.time} aria-label={`${t.title}: time`} value={times[i] ?? ''} onChange={(e) => setTimes(times.map((x, k) => (k === i ? e.target.value || null : x)))} />
            </li>
          ))}
        </ul>
      ),
    foot: (
      <>
        {at === 2 && chosen.length > 0 && (
          <div className={css.total}>
            <span>
              <b>{total ? `${aboutTime(total)} planned` : 'No times yet'}</b>
              <span className={ui.faint}>{['', 'One thing picked', 'Two things picked', 'Three things picked'][chosen.length]}</span>
            </span>
            <Bar value={chosen.length / PICKS} />
          </div>
        )}
        <div className={css.buttons}>
          <Btn ghost size="lg" onClick={at === 3 ? () => setStep(2) : at === 2 && startedWithNotes && notes.length ? () => setStep(1) : skip}>
            {at === 3 || (at === 2 && startedWithNotes && notes.length) ? 'Back' : 'Not today'}
          </Btn>
          {at === 1 ? (
            <Btn block size="lg" onClick={() => setStep(2)}>
              Next
            </Btn>
          ) : at === 2 ? (
            <Btn block size="lg" disabled={!chosen.length} onClick={suggest}>
              Set the times
            </Btn>
          ) : (
            <Btn block size="lg" icon="tick" onClick={() => void finish()}>
              The day is set
            </Btn>
          )}
        </div>
      </>
    ),
  };
}

/** Plan the day on the phone. */
export function PlanDaySheet({ onClose }: { onClose: () => void }) {
  const p = usePlanDay(onClose);
  return (
    <Sheet open variant="tall" title={p.title} onClose={p.skip} closeLabel="Skip">
      <p className={css.stepNo}>{p.label}</p>
      <p className={ui.muted}>{p.sub}</p>
      <div className={css.body}>{p.body}</div>
      <div className={css.foot}>{p.foot}</div>
    </Sheet>
  );
}

