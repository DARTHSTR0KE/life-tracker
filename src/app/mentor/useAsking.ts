// When the mentor asks (rules/mentor.ts `nextAsk`), from everything the day knows. The pop-up shows it;
// notifications and the watch use the same answer. One row of the day says what stands on all devices.
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../../data/db';
import { factOf } from '../../data/factsRepo';
import { snoozeOf } from '../../data/mentorRepo';
import { ruleOf } from '../../data/settings';
import { askNote, NO_ASKS, STANDS_MIN, type AskNote } from '../../rules/asks';
import { addDays, dayStart, minuteOfDay } from '../../rules/day';
import { ASK, nextAsk, type NextAsk } from '../../rules/mentor';
import { asleepAt } from '../../rules/myDay';
import { noNudgeSpans } from '../../rules/planTime';
import { dayAfter } from '../../rules/slips';
import { useEnded } from './useEnded';
import type { Mentor } from './useMentor';

const MIN = 60_000;
/** When he last did something here: ticked, started, stopped, wrote something down. */
async function lastDone(since: string): Promise<string | null> {
  const [tasks, steps, sessions, notes] = await Promise.all([
    db.tasks.filter((t) => t.created_at >= since || (t.completed_at ?? '') >= since).toArray(),
    db.task_steps.filter((s) => s.done && s.updated_at >= since).toArray(),
    db.focus_sessions.filter((f) => f.started_at >= since && !f.deleted_at).toArray(),
    db.brain_dump.filter((n) => n.created_at >= since).toArray(),
  ]);
  const all = [...tasks.flatMap((t) => [t.created_at, t.completed_at ?? '']), ...steps.map((s) => s.updated_at), ...notes.map((n) => n.created_at), ...sessions.map((f) => new Date(Date.parse(f.started_at) + (f.actual_min ?? 0) * MIN).toISOString())];
  return all.sort().at(-1) || null;
}

export interface Asking {
  /** The next one, and whether it is due now. */
  next: NextAsk | null;
  due: boolean;
  /** What stands: due now, or asked and not answered yet. */
  stands: { why: NextAsk['why']; id: string | null } | null;
  note: AskNote;
  /** What the mentor's line is about: the same as long as it is the same question. `line`: the one another device chose. */
  about: string;
  line: number | null;
  /** "Ask in 5 min": until then (ms) his clock waits with its question. */
  wait: number | null;
  /** When he last did something here (ms); null: not known, or nothing today. */
  active: number | null;
}

export function useAsking(m: Mentor, pausedUntil: number | null = null): Asking {
  const { d } = m;
  const zero = dayStart(d.day, 0).getTime();
  const facts = useLiveQuery(
    async () => {
      const [asks, rest, alone, snooze, active] = await Promise.all([factOf(d.day, 'asks'), factOf(d.day, 'rest'), factOf(d.day, 'alone'), factOf(d.day, 'snooze'), lastDone(new Date(zero).toISOString())]);
      return { day: d.day, asks, rest, alone: !!alone, snooze, active };
    },
    [d.day, zero],
  );
  const ended = useEnded(d.focus?.task_id ? d.focus : null);
  return useMemo(() => {
    const note = facts ? askNote(facts.asks) : NO_ASKS;
    // Nothing is asked before it is known what was asked already.
    if (!facts || facts.day !== d.day) return { next: null, due: false, stands: null, note, about: '', line: null, wait: null, active: null };
    const t = d.now.getTime();
    const minute = (iso: string | null) => (iso ? (Date.parse(iso) - zero) / MIN : null);
    const { asks } = d.settings;
    const wait = d.focus?.task_id ? snoozeOf(facts.snooze, d.focus.id) : null;
    const roundEnd = d.focus?.task_id ? Math.max(minute(d.focus.started_at)! + d.focus.planned_min, wait === null ? 0 : (wait - zero) / MIN) : null;
    const forBoth = !!d.dateDay || !!d.movie?.started_at || noNudgeSpans(d.plans, t, ruleOf(d.settings)).some((s) => s.from <= t);
    const quiet = forBoth || (pausedUntil ?? 0) > t || d.settings.goodnightDay === d.evening || (!!d.settings.myDay && asleepAt(d.now, d.hours));
    const alone = d.off || facts.alone || !m.tasks.length;
    const more = d.lunch && dayAfter(m.slips, addDays(d.evening, -1)).askMore ? [minuteOfDay(d.lunch.at, d.from) + d.lunch.min + ASK.quiet] : [];
    const next = nextAsk({
      now: m.now,
      day: m.day,
      roundEnd,
      held: quiet ? [] : m.held.map((x) => ({ id: x.id, at: minute(x.hold_at)! })),
      last: minute(note.at || null),
      active: minute(facts.active),
      asked: note.n,
      // His own clock may end whenever it likes. On a day off nothing comes by itself, and neither when nothing waits for today.
      off: !asks.on || (quiet && roundEnd === null),
      most: alone ? 0 : asks.max + d.helps.asks,
      from: minuteOfDay(asks.from, d.from),
      inMeetings: !asks.meetings,
      also: d.off || facts.alone ? [] : [...(facts.rest ? [minute(facts.rest)!] : []), ...more],
    });
    // The day is looked at every half minute; a clock ends to the second.
    const due = !!next && (next.at <= m.now || (next.why === 'round' && ended && Date.now() >= (wait ?? 0)));
    const open = note.open && note.why === 'quiet' && roundEnd === null && asks.on && !quiet && t - Date.parse(note.at) < STANDS_MIN * MIN;
    const stands = due ? { why: next.why, id: next.id ?? (next.why === 'round' ? (d.focus?.task_id ?? null) : null) } : open ? { why: 'quiet' as const, id: null } : null;
    const why = stands?.why ?? next?.why ?? 'quiet';
    const id = stands ? stands.id : (next?.id ?? (why === 'round' ? (d.focus?.task_id ?? null) : null));
    const about = why === 'round' ? `${d.focus?.id} ${d.focus?.planned_min} ${wait ?? ''}` : why === 'held' ? `${id} ${m.held.find((x) => x.id === id)?.hold_at}` : `${d.day} ${note.n - (open ? 1 : 0)}`;
    // Shown somewhere already: it was said there, with that line.
    const line = note.open && note.why === why && note.id === id && t - Date.parse(note.at) < STANDS_MIN * MIN ? note.line : null;
    return { next, due, stands, note, about, line, wait, active: facts.active ? Date.parse(facts.active) : null };
  }, [facts, m, d, zero, pausedUntil, ended]);
}
