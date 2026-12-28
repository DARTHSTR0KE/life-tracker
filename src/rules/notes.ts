// The phone's notifications (docs/FEATURE-NEW-LOOK.md § 6): each names the thing, says why now and can
// be answered there. This says which ones are ahead; the phone rings at their time by itself
// (android/…/Notes.kt), with what the widgets know by then: a tick there counts, and so do the steps.
// Everything here is pure, and the same inputs always give the same keys, so nothing comes twice.
import type { ComicNews } from './comics';
import { cap1, said } from '../content/mentor';
import { addDays, dayKey, dayStart, type DayRule } from './day';
import type { HabitId } from './habits';
import { theEvent, type MDay, type NextAsk } from './mentor';
import type { PlannedReminder } from './notify';
import { kindOf } from './planKinds';
import { planSpan, shortName, spellOut, type TimedPlan } from './planTime';
import { count, inWords, spelled } from './words';
import { at12, span12, time12 } from './clock12';

const MIN = 60_000;
export const NOTES = {
  /** A task with a time, and an event that is over. */
  task: 10,
  ended: 10,
  /** Before a meeting, and how long after its beginning the note may stand. */
  meeting: 5,
  stands: 10,
  /** "Keep reminding me": so many more times, so far apart. */
  again: { times: 3, apart: 10 },
  /** Before he has to leave. */
  leave: 15,
  /** The day before a plan, and before a trip (for the bag). */
  eve: '18:00',
  pack: '18:40',
  packAgain: 30,
  /** Before the day is closed. */
  habits: 45,
  gap: { min: 20, waited: 3, small: 15, after: 5 },
  steps: { from: 18 * 60, to: 21 * 60, min: 500, max: 4000, aMinute: 100 },
  /** A day off, a gym: an "event" that long is no call that ran over. */
  longest: 4 * 60,
  /** The phone asks only when nobody answered on the laptop or the watch for this long. */
  away: 10,
  /** New chapters: in the evening, and not before work is over. */
  chapters: '19:30',
  /** After he wakes: what he tries this week. */
  morning: 30,
  /** Days ahead for what has its own time. */
  ahead: 14,
} as const;

export type NoteKind = 'task' | 'meeting' | 'ask' | 'held' | 'event' | 'gap' | 'steps' | 'leave' | 'pack' | 'eve' | 'habits' | 'day' | 'bedtime' | 'today' | 'talk' | 'chapters';
/**
 * What a button does. With `route` the app opens there; else the answer waits for the app like a tick on
 * a widget (data/noteActions.ts), and the note is gone. `ok`: nothing more than that.
 */
export interface NoteButton {
  act: 'ok' | 'hour' | 'good' | 'done' | 'later' | 'over' | 'longer' | 'tomorrow' | 'walk' | 'left' | 'morning' | 'open' | 'notalk' | 'there' | 'more';
  label: string;
  route?: string;
}
export interface Note {
  key: string;
  /** Notes with the same one are one notification: the second takes the place of the first. */
  tag?: string;
  kind: NoteKind;
  day: string;
  at: number;
  /** From then on it says nothing useful any more: it goes, or doesn't come. */
  until: number;
  title: string;
  body: string;
  /** Where a tap on it goes. */
  route: string;
  buttons: NoteButton[];
  /** The task or plan it is about. */
  target: string | null;
  /** One of his six a day. */
  counts: boolean;
  /** Said only with so many steps missing; {n} and {m} are filled in on the phone. */
  goal?: number;
  /** What {left} counts down to: "10 minutes" when it comes on time, less when the phone was late. */
  clock?: number;
  /** The habits that are open now; the phone leaves out what was ticked since, and what no longer fits before `closes`. */
  habits?: HabitLeft[];
  closes?: number;
  /** The small round picture on its right: art/round/<world>-<pic>.webp (notePicture.ts). */
  pic?: string;
  /** ask, held: the number of the mentor's line, which goes with the question. */
  nr?: number;
  /** task, meeting: what it is called, for three at once ("Call the bank, Gym and Send the deck"). */
  name?: string;
  /** The watch says this one. The phone only when the watch can't (Notes.kt). */
  only?: 'watch';
  /** Where it is he leaves for, and when it starts: the watch says "39 min to the ferry". */
  to?: { name: string; at: number };
}
export interface HabitLeft {
  id: HabitId;
  label: string;
  /** How long it takes, in minutes. */
  min: number;
}

export interface NoteTask {
  id: string;
  title: string;
  status: string;
  plan_day: string | null;
  plan_time: string | null;
  estimate_min: number | null;
  deleted_at?: string | null;
  /** "Keep reminding me". */
  remind_again?: boolean;
  /** The next open step, and whether it is the first one. */
  step?: { title: string; first: boolean } | null;
}
export interface NoteMeeting {
  id: string;
  key: string;
  title: string;
  from: number;
  to: number;
  /** Minutes to get there. */
  way?: number;
}
export interface NoteAsk {
  /** The mentor's line, and its number for the other devices. */
  say?: string;
  nr?: number;
  why: NextAsk['why'];
  at: number;
  id: string | null;
  body: string;
}
export interface NotesInput {
  now: number;
  day: string;
  rule: DayRule;
  /** The mentor's day (rules/mentorDay.ts), in minutes after the day's midnight. */
  m: MDay & { off: boolean };
  gaps: readonly { from: number; to: number }[];
  /** He sleeps, a film is on, a date day: nothing comes in here, apart from what he has to leave for. */
  quiet: readonly { from: number; to: number }[];
  /** Never before this clock time. */
  from: string;
  inMeetings: boolean;
  tasks: readonly NoteTask[];
  /** The task whose clock runs now. */
  running: string | null;
  plans: readonly (TimedPlan & { id: string; travel_min?: number | null; bag?: readonly { done: boolean }[] | null })[];
  /** Special days with a way to get there: "Leave the house". */
  outings: readonly { id: string; title: string; day: string; at: number; leave: number; travel: number | null }[];
  events: readonly (TimedPlan & { id: string })[];
  /** What rings 5 minutes before: the timed events he shows, without his ticks; `id` is the event's own. */
  meetings?: readonly NoteMeeting[];
  /** When he last did anything here (ms). */
  active: number | null;
  /** The mentor's next question, when this phone may ask it, and what it says. */
  ask: NoteAsk | null;
  /** The same question at its own time, for when the watch asks it and can't. */
  askWatch?: NoteAsk | null;
  /** Something small that has waited three days, and how long it takes. */
  small: { id: string; title: string; min: number } | null;
  /** When no task fits: a series with something new, and what it says about it. */
  chapter?: { id: string; line: string; min: number } | null;
  /** New chapters he wants to hear about, one note a day (rules/comics.ts). */
  news?: readonly (ComicNews & { at: number; until: number })[];
  steps: { have: number; goal: number };
  /** Already for a walk today, or "Skip". */
  walked: boolean;
  /** When the day is closed (ms), and the habits still open. */
  closeAt: number | null;
  habits: readonly HabitLeft[];
  /** A plan whose bag he left for the morning. */
  packMorning: string | null;
  /** When he wakes, on a day. */
  wake: (day: string) => number;
  remindPlans: boolean;
}

const at = (day: string, hm: string) => dayStart(day, 0).getTime() + (Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5))) * MIN;
const IST = 330;
const clock = (ms: number): string => {
  const m = ((Math.floor(ms / MIN) + IST) % 1440 + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekdayOf = (day: string): string => DAYS[new Date(`${day}T12:00:00Z`).getUTCDay()];
const minutes = (n: number) => count(n, 'minute');
/** "Open last week’s draft" in the middle of a line. */
const inside = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t).replace(/[.!]+$/, '');
const dot = (t: string) => (/[.!?…]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);
/** "dinner" for Dinner, "the client call" for Client call. */
const before = (title: string) => (/^(lunch|dinner|breakfast)$/i.test(title.trim()) ? title.trim().toLowerCase() : theEvent(title));

/** "1,400 steps to go". 100 steps a minute, in fives. */
export function stepsWords(left: number, next: string | null): { title: string; body: string } {
  const m = Math.ceil(left / NOTES.steps.aMinute / 5) * 5;
  return { title: `${left.toLocaleString('en-IN')} steps to go`, body: `A ${m} minute walk does it${next ? `, with time to spare before ${before(next)}` : ''}.` };
}
export const stepsLeft = (have: number, goal: number): number | null => (goal - have >= NOTES.steps.min && goal - have <= NOTES.steps.max ? goal - have : null);

/** What still fits before the day closes: the shortest first, as long as they fit together, and never more than two. */
export function habitsThatFit(open: readonly HabitLeft[], room: number): HabitLeft[] {
  const out: HabitLeft[] = [];
  let left = Math.min(room, NOTES.habits);
  for (const h of [...open].sort((a, b) => a.min - b.min)) {
    if (out.length === 2 || h.min > left) break;
    out.push(h);
    left -= h.min;
  }
  return out;
}
export interface HabitWords {
  title: string;
  body: string;
  /** What the button starts: only what the words name. */
  start: HabitId[];
}
/** "Two habits left", or "One habit still fits" when the rest is for tomorrow. The phone says the same (Notes.kt); both are tested with notes.json. */
export function habitWords(open: readonly HabitLeft[], room: number): HabitWords | null {
  const now = habitsThatFit(open, room);
  if (!now.length) return null;
  const all = now.length === open.length;
  const one = now.length === 1;
  const min = now.reduce((s, h) => s + h.min, 0);
  const names = cap1(now.map((h, i) => (i ? h.label.toLowerCase() : h.label)).join(' and '));
  return {
    title: `${one ? 'One habit' : 'Two habits'} ${all ? 'left' : `still fit${one ? 's' : ''}`}`,
    body: `${names}. ${spelled(min)} minute${min === 1 ? '' : 's'}${one ? '' : ' for both'}.${all ? '' : ' The rest can wait until tomorrow.'}`,
    start: now.map((h) => h.id),
  };
}

type Draft = Omit<Note, 'counts' | 'day' | 'route'> & { counts?: boolean; route?: string; /** He has to know it whatever is on. */ always?: boolean };

/** Birthdays, date days, films and bedtime (notify.ts), with their buttons. None of his six a day. */
export function reminderNote(r: PlannedReminder): Note {
  const open: NoteButton[] =
    r.kind === 'bedtime' ? [{ act: 'open', label: 'Goodnight', route: '/goodnight' }, { act: 'ok', label: 'Not yet' }]
    : r.route.startsWith('/us/plan/') ? [{ act: 'open', label: 'Open the plan', route: r.route }, { act: 'ok', label: 'Got it' }]
    : r.route.startsWith('/us/notes') ? [{ act: 'open', label: 'Open the notes', route: r.route }, { act: 'ok', label: 'Got it' }]
    : r.route.startsWith('/saved/') ? [{ act: 'open', label: 'Open', route: r.route }]
    : [{ act: 'ok', label: 'Got it' }];
  return { key: r.key, kind: r.kind === 'bedtime' ? 'bedtime' : 'day', day: dayKey(r.at, 0), at: r.at, until: r.at + (r.kind === 'bedtime' ? 90 : 12 * 60) * MIN, title: r.title, body: r.body, route: r.route, buttons: open, target: null, counts: false };
}

export interface MorningInput {
  now: number;
  /** The days it may come on, each with when he wakes and what he has planned for it, in its order. */
  days: readonly { day: string; wake: number; tasks: readonly { title: string; time: string | null }[]; /** Nobody picks work on it. */ off: boolean }[];
  threeOut: boolean;
  own: readonly string[];
}
/** What he tries this week, in the morning: his three things, and his own line. */
export function morningNotes(i: MorningInput): Note[] {
  const out: Note[] = [];
  for (const d of i.days) {
    const at = d.wake + NOTES.morning * MIN;
    const until = at + 4 * 60 * MIN;
    if (until <= i.now) continue;
    const base = { day: d.day, at, until, target: null, counts: false };
    const own = i.own.map((o) => dot(cap1(o)));
    const three = d.tasks.slice(0, 3);
    if (i.threeOut && three.length)
      out.push({ ...base, key: `today:${d.day}`, kind: 'today', title: three.length === 1 ? 'One thing today' : `${inWords(three.length)} things today`, body: [...three.map((t) => `${t.time ? `${time12(t.time)} ` : ''}${dot(t.title)}`), ...own].join('\n'), route: '/', buttons: [{ act: 'ok', label: 'Got it' }] });
    else if (i.threeOut && !d.off)
      out.push({ ...base, key: `today:${d.day}`, kind: 'today', title: 'Three things today?', body: ['Two minutes to pick them.', ...own].join('\n'), route: '/plan', buttons: [{ act: 'open', label: 'Plan the day', route: '/plan' }, { act: 'ok', label: 'Not now' }] });
    else if (own.length) out.push({ ...base, key: `own:${d.day}`, kind: 'today', title: 'You wanted to try this', body: own.join('\n'), route: '/', buttons: [{ act: 'ok', label: 'Got it' }] });
  }
  return out;
}

/** "Five minutes": the talk about what slipped. It stands until he goes to bed. */
export const talkNote = (day: string, at: number, title: string, body: string): Note => ({
  key: `talk:${day}`, kind: 'talk', day, at, until: at + 4 * 60 * MIN, title, body, route: '/why', target: day, counts: false,
  buttons: [{ act: 'open', label: 'Five minutes', route: '/why' }, { act: 'notalk', label: 'Not today' }],
});

/** Every note ahead, the first one first. */
export function notesAhead(i: NotesInput): Note[] {
  const zero = dayStart(i.day, 0).getTime();
  const ms = (m: number) => zero + m * MIN;
  const meetings = i.inMeetings ? [] : i.m.events.map((e) => ({ from: ms(e.leave ?? e.from), to: ms(e.to) }));
  const never = [...i.quiet, ...meetings];
  /** The first moment from `t` on when it may ring. */
  const free = (t: number): number => {
    const day = dayKey(t, 0);
    let x = Math.max(t, clock(t) >= '05:00' ? at(day, i.from) : t);
    for (let k = 0; k <= never.length; k++) {
      const s = never.find((n) => x >= n.from && x < n.to);
      if (!s) break;
      x = s.to;
    }
    return x;
  };
  const out: Note[] = [];
  const add = (n: Draft | null) => {
    if (!n) return;
    const { always, ...rest } = n;
    const when = always ? n.at : free(n.at);
    if (when >= n.until || n.until <= i.now) return;
    out.push({ route: '/', counts: true, ...rest, day: dayKey(when, 0), at: when });
  };

  /** When what he is in at that moment is over, one straight after the other too. */
  const over = (t: number): number => {
    let x = t;
    for (let k = 0; k <= meetings.length; k++) x = meetings.find((n) => x >= n.from && x < n.to)?.to ?? x;
    return x;
  };

  for (const t of i.tasks) taskNotes(t, i, over).forEach(add);
  if (i.askWatch) add({ ...askNoteOf(i.askWatch, i), only: 'watch', always: true });
  if (i.ask) add(askNoteOf(i.ask, i));
  for (const e of i.meetings ?? []) add(meetingNote(e, i));
  for (const e of i.events) add(endedNote(e, i, ms));
  add(gapNote(i, ms));
  add(stepsNote(i, ms, free));
  add(habitsNote(i, free));
  for (const n of i.news ?? []) add(newsNote(n));
  if (i.remindPlans) out.push(...planNotes(i, free));
  return out.sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}

/**
 * A task with a time rings ten minutes before and at the time, as one notification. The phone only rings
 * for what it knew before its minute, so a task made nine minutes before rings at the time only; one made
 * for a time that has just passed rings at once (Notes.kt). He set the time, so it is not one of his six.
 * In a meeting it waits for the end, however long that takes, and then says since when it is meant to go.
 */
function taskNotes(t: NoteTask, i: NotesInput, over: (t: number) => number): Draft[] {
  if (t.status !== 'open' || t.deleted_at || !t.plan_day || !t.plan_time || t.id === i.running || t.plan_day < i.day || t.plan_day > addDays(i.day, 3)) return [];
  const start = at(t.plan_day, t.plan_time);
  const lines = [t.step ? `${t.step.first ? 'First' : 'Next'} step: ${dot(inside(t.step.title))}` : '', t.estimate_min ? `${minutes(t.estimate_min)}.` : ''].filter(Boolean);
  const key = `task:${t.id}:${t.plan_day}:${t.plan_time}`;
  const name = t.title.trim().replace(/[.]+$/, '');
  const ring = over(start);
  const late = `${name}, from ${at12(start)}`;
  const both = {
    kind: 'task', name, tag: `task:${t.id}`, target: t.id, route: `/tasks/${t.id}`, clock: start, body: lines.join(' ') || 'You kept this time for it.', counts: false,
    buttons: [{ act: 'open', label: 'Start now', route: `/focus/${t.id}?go=1` }, { act: 'hour', label: 'Move 1 hour' }],
  } satisfies Partial<Draft>;
  return [
    { ...both, key, at: start - NOTES.task * MIN, until: start, title: `${name} in {left}` },
    { ...both, key: `${key}:now`, at: ring, until: ring + 20 * MIN, title: ring > start ? late : `${name}, now` },
    ...(t.remind_again ? Array.from({ length: NOTES.again.times }, (_, k) => ring + (k + 1) * NOTES.again.apart * MIN).map((at, k) => ({ ...both, key: `${key}:now:${k + 1}`, at, until: at + 20 * MIN, title: late })) : []),
  ];
}

/** With a way to get there, "Time to leave" when it begins, whatever is on. Else "Design review in 5 minutes", unless he is in the one before it, which goes on longer. The calendar said when, so it is not one of his six. */
function meetingNote(e: NoteMeeting, i: NotesInput): Draft | null {
  const at = e.from - (e.way || NOTES.meeting) * MIN;
  if (!e.way && ((i.meetings ?? []).some((x) => x.id !== e.id && x.from < e.from && x.to > e.from) || i.quiet.some((q) => at >= q.from && at < q.to))) return null;
  const zero = dayStart(dayKey(e.from, 0), 0).getTime();
  return {
    key: `meet:${e.key}:${Math.round(e.from / MIN)}`, kind: 'meeting', at, until: e.from + NOTES.stands * MIN, clock: e.from, target: e.id, name: e.title.trim(), route: '/day', always: true, counts: false,
    ...(e.way
      ? { title: 'Time to leave', body: `${e.title.trim()} at ${at12(e.from)}. ${cap1(minutes(e.way))} to get there.`, to: { name: e.title.trim(), at: e.from }, buttons: [{ act: 'ok', label: 'On my way' }] }
      : { title: `${e.title.trim()} in {left}`, body: `${span12((e.from - zero) / MIN, (e.to - zero) / MIN)}.`, buttons: [{ act: 'there', label: 'I’m there' }] }),
  };
}

function askNoteOf(a: NoteAsk, i: NotesInput): Draft {
  const t = i.tasks.find((x) => x.id === a.id);
  const name = t ? said(t.title) : null;
  const key = `${a.why}:${a.id ?? ''}:${Math.round(a.at / MIN)}`;
  const until = a.at + 30 * MIN;
  const tag = `ask:${a.why}:${a.id ?? ''}`;
  // His own clock, and what he asked for himself, are never one of the six.
  const counts = a.why === 'quiet';
  if (a.why === 'held' && t)
    return { key, tag, kind: 'held', at: a.at, until: a.at + 120 * MIN, target: t.id, route: `/focus/${t.id}?v=held`, counts, nr: a.nr, title: a.say ?? `Back to ${name}?`, body: a.body, buttons: [{ act: 'open', label: 'Get back in', route: `/focus/${t.id}?v=held` }, { act: 'later', label: 'Later' }] };
  if (!t) return { key, tag, counts, kind: 'ask', at: a.at, until, target: null, route: '/', nr: a.nr, title: a.say ?? 'How’s it going?', body: a.body, buttons: [{ act: 'good', label: 'Good' }, { act: 'open', label: 'What fits now?', route: '/fits' }] };
  return { key, tag, counts, kind: 'ask', at: a.at, until, target: t.id, route: `/focus/${t.id}`, nr: a.nr, title: a.say ?? 'How’s it going?', body: a.body, buttons: [{ act: 'more', label: '+15 min' }, { act: 'done', label: 'Done' }, { act: 'open', label: 'Stuck', route: `/focus/${t.id}?v=stuck` }] };
}

/** A call that may have run over: nothing was done here since it should have ended. */
function endedNote(e: NotesInput['events'][number], i: NotesInput, ms: (m: number) => number): Draft | null {
  const s = planSpan(e, i.rule);
  if (!s.timed || s.to - s.from > NOTES.longest * MIN || dayKey(s.to, 0) !== i.day || i.m.off || s.to < ms(i.m.start) || s.to > ms(i.m.end)) return null;
  if (i.active !== null && i.active >= s.to) return null;
  const ring = s.to + NOTES.ended * MIN;
  // The next one has begun: he has moved on.
  if (i.events.some((x) => x.id !== e.id && planSpan(x, i.rule).from <= ring && planSpan(x, i.rule).to > s.to)) return null;
  return {
    key: `event:${e.id}:${s.to}`, kind: 'event', at: ring, until: ring + 30 * MIN, target: e.id,
    title: `Still on ${theEvent(e.title.trim())}?`, body: `It was meant to end at ${at12(s.to)}.`,
    buttons: [{ act: 'over', label: 'It’s over' }, { act: 'longer', label: '30 more minutes' }],
  };
}

function gapNote(i: NotesInput, ms: (m: number) => number): Draft | null {
  const what = i.small ?? i.chapter;
  if (!what || i.m.off) return null;
  const now = (i.now - ms(0)) / MIN;
  const need = Math.max(NOTES.gap.min, what.min);
  // One that follows something: his free morning is no gap.
  const g = i.gaps.find((x) => x.to - x.from >= need && x.to > now + need && x.to < i.m.end && i.m.events.some((e) => Math.abs(e.to - x.from) < 1));
  if (!g) return null;
  if (!i.small)
    return {
      key: `gap:${i.day}`, kind: 'gap', at: ms(g.from + NOTES.gap.after), until: ms(g.to - what.min), target: null, route: `/shelf/comic/${what.id}`,
      title: `Free until ${at12(ms(g.to))}`, body: i.chapter!.line,
      buttons: [{ act: 'open', label: 'Read it', route: `/shelf/comic/${what.id}` }, { act: 'ok', label: 'Not now' }],
    };
  return {
    key: `gap:${i.day}`, kind: 'gap', at: ms(g.from + NOTES.gap.after), until: ms(g.to - i.small.min), target: i.small.id, route: `/tasks/${i.small.id}`,
    title: `Free until ${at12(ms(g.to))}`, body: `${cap1(i.small.title.trim())} takes ${minutes(i.small.min)}.`,
    buttons: [{ act: 'open', label: 'Do it now', route: `/focus/${i.small.id}?go=1` }, { act: 'tomorrow', label: 'Tomorrow' }],
  };
}

/** "Chapter 214 is out", in the evening: one for all of them. */
function newsNote(n: ComicNews & { at: number; until: number }): Draft {
  const route = n.ids.length === 1 ? `/shelf/comic/${n.ids[0]}` : '/shelf/all?kind=comics';
  return { key: `chapters:${n.day}`, kind: 'chapters', at: n.at, until: n.until, target: null, route, title: n.title, body: n.body, buttons: [{ act: 'open', label: 'Read it', route }, { act: 'ok', label: 'Later' }] };
}

function stepsNote(i: NotesInput, ms: (m: number) => number, free: (t: number) => number): Draft | null {
  const left = stepsLeft(i.steps.have, i.steps.goal);
  if (left === null || i.walked) return null;
  const { from, to } = NOTES.steps;
  const need = Math.ceil(left / NOTES.steps.aMinute / 5) * 5 + 10;
  const all = i.m.events.map((e) => ({ title: e.title, from: ms(e.leave ?? e.from), to: ms(e.to) })).sort((a, b) => a.from - b.from);
  // After six the first hour is for coming home; then the first room for it.
  for (const m of [from + 60, from + 90, from + 30, from + 120, from + 150, from]) {
    const t = ms(m);
    if (t + 20 * MIN <= i.now || free(t) !== t || t + need * MIN > ms(to) + 30 * MIN) continue;
    const next = all.find((e) => e.to > t);
    if (next && next.from < t + need * MIN) continue;
    const soon = next && next.from - t < 3 * 60 * MIN ? next.title : null;
    return { key: `steps:${i.day}`, kind: 'steps', at: t, until: ms(to), target: null, goal: i.steps.goal, title: '{n} steps to go', body: stepsWords(left, soon).body.replace(/^A \d+/, 'A {m}'), buttons: [{ act: 'walk', label: 'I’m walking' }] };
  }
  return null;
}

function habitsNote(i: NotesInput, free: (t: number) => number): Draft | null {
  if (i.closeAt === null || !i.habits.length) return null;
  const at = free(i.closeAt - NOTES.habits * MIN);
  const words = habitWords(i.habits, (i.closeAt - at) / MIN);
  return {
    key: `habits:${i.day}`, kind: 'habits', at, until: i.closeAt, target: null, habits: [...i.habits], closes: i.closeAt,
    // It is said again when it rings, with what is open then (Notes.kt).
    title: words?.title ?? '', body: words?.body ?? '', buttons: [{ act: 'open', label: words?.start.length === 2 ? 'Start both' : 'Start', route: `/?habits=${words?.start.join(',') ?? ''}` }, { act: 'ok', label: 'Skip today' }],
  };
}

/** He is there for these, not for the place: "Ferry at 11:00". */
const RIDES = ['ferry', 'flight', 'train', 'bus'];

/** Leaving, the bag, and the day before. They are not among his six a day. */
function planNotes(i: NotesInput, free: (t: number) => number): Note[] {
  const out: Note[] = [];
  const push = (n: Omit<Note, 'counts' | 'day'>, always = false) => {
    const when = always ? n.at : free(n.at);
    if (when < n.until && n.until > i.now && when - i.now < NOTES.ahead * 24 * 60 * MIN) out.push({ ...n, counts: false, day: dayKey(when, 0), at: when });
  };
  /** 15 minutes before; and at its minute, which is the watch's. */
  const leave = (n: Omit<Note, 'counts' | 'day' | 'kind' | 'at' | 'title'> & { clock: number }) => {
    push({ ...n, kind: 'leave', at: n.clock - NOTES.leave * MIN, title: 'Leave in {left}' }, true);
    push({ ...n, key: `${n.key}:now`, tag: n.key, only: 'watch', kind: 'leave', at: n.clock, until: Math.max(n.until, n.clock + 10 * MIN), title: 'Leave now' }, true);
  };
  const last = addDays(i.day, NOTES.ahead);
  const away = (title: string, travel: number | null, start: number) => (travel ? `${title} is ${minutes(travel)} away.` : `${title} starts at ${at12(start)}.`);
  for (const p of spellOut(i.plans, i.day, last) as NotesInput['plans'][number][]) {
    if (p.deleted_at || p.event) continue;
    const s = planSpan({ ...p, left_at: null }, i.rule);
    const gone = !!p.left_at && Date.parse(p.left_at) > s.leave - 12 * 60 * MIN;
    const trip = kindOf(p) === 'trip';
    const name = cap1(shortName(p));
    const has = !!p.leave_at;
    if (s.to <= i.now || gone) continue;
    if (has)
      leave({
        key: `leave:${p.id}:${p.start_date}:${p.leave_at}`, until: Math.max(s.leave, s.from), target: p.id, route: '/',
        clock: s.leave, body: away(name, p.travel_min ?? null, s.from), to: { name: RIDES.includes(p.going_by as string) ? cap1(p.going_by!) : name, at: s.from }, buttons: [{ act: 'left', label: 'On my way' }],
      });
    const eve = addDays(s.first, -1);
    const day = weekdayOf(s.first);
    const open = (p.bag ?? []).filter((b) => !b.done).length;
    if (trip && (open > 0 || !p.bag?.length)) {
      const list = open ? `${inWords(open)} thing${open === 1 ? '' : 's'} on the list. ` : '';
      const when = has ? `You leave at ${time12(p.leave_at!)} on ${day}.` : `You go on ${day}.`;
      const bag = `/us/plan/${p.id}/bag`;
      push({ key: `pack:${p.id}:${p.start_date}`, kind: 'pack', at: at(eve, NOTES.pack), until: at(eve, '23:00'), target: p.id, route: bag, title: `Pack for ${name} tonight?`, body: `${list}${when}`, buttons: [{ act: 'open', label: 'Tonight', route: bag }, { act: 'morning', label: 'Tomorrow' }] });
      if (i.packMorning === p.id) push({ key: `pack2:${p.id}:${p.start_date}`, kind: 'pack', at: Math.min(i.wake(s.first) + NOTES.packAgain * MIN, s.leave - 90 * MIN), until: s.leave, target: p.id, route: bag, title: `Pack for ${name}`, body: `${list}${has ? `You leave at ${time12(p.leave_at!)}.` : ''}`.trim(), buttons: [{ act: 'open', label: 'Open the list', route: bag }] }, true);
    } else if (has && !p.repeat_weekly)
      push({ key: `eve:${p.id}:${p.start_date}`, kind: 'eve', at: at(eve, NOTES.eve), until: at(eve, '22:30'), target: p.id, route: `/us/plan/${p.id}`, title: `${name} on ${day}`, body: `Leave the house at ${time12(p.leave_at!)}.`, buttons: [{ act: 'ok', label: 'Got it' }] });
  }
  for (const o of i.outings) {
    if (o.leave >= o.at || o.at <= i.now) continue;
    const eve = addDays(o.day, -1);
    push({ key: `eve:${o.id}:${o.day}`, kind: 'eve', at: at(eve, NOTES.eve), until: at(eve, '22:30'), target: null, route: `/us/plan/${o.id}`, title: `${cap1(o.title)} on ${weekdayOf(o.day)}`, body: `Leave the house at ${at12(o.leave)}.`, buttons: [{ act: 'ok', label: 'Got it' }] });
    leave({ key: `leave:${o.id}:${o.day}:${clock(o.leave)}`, until: o.at, target: null, route: `/us/live/${o.id}`, clock: o.leave, body: away(cap1(o.title), o.travel, o.at), to: { name: cap1(o.title), at: o.at }, buttons: [{ act: 'open', label: 'On my way', route: `/us/live/${o.id}?start=1` }] });
  }
  return out;
}

// ── The watch ([91] to [93]): it buzzes by itself, with two round buttons ────────────────────────
/** ask, held: what the mentor asks. leave: at the minute he leaves. clock: another clock that ends. task: one with a time, twice. meeting: 5 minutes before. film: "Film starting?" */
export interface WatchAsk {
  key: string;
  kind: 'ask' | 'held' | 'leave' | 'clock' | 'task' | 'meeting' | 'film';
  at: number;
  until: number;
  /** "the report", "Ferry at 11:00", "20 min of reading" */
  line: string;
  /** The task, or the plan he leaves for. */
  target: string;
  /** ask, held: the mentor's line, and its number. */
  say?: string;
  nr?: number;
  /** leave: "the ferry". leave, task and meeting: when it starts. */
  to?: string;
  start?: number;
}
/** The clock that runs, for the ring on the watch. */
export interface WatchClock {
  id: string;
  line: string;
  from: number;
  min: number;
}
export interface WatchAsksInput {
  /** The mentor's next question, at its own time: the watch doesn't wait. */
  ask: { why: NextAsk['why']; at: number; id: string | null; title: string | null; say?: string; nr?: number } | null;
  /** The notes ahead: the watch takes the ones about leaving. */
  notes: readonly Note[];
  /** A clock without a task: reading. */
  other: { id: string; line: string; end: number } | null;
  /** The films ahead that haven't started. */
  films?: readonly { id: string; t: string; at: number }[];
  /** The switches under "Buzz on the watch". */
  on: { ask: boolean; leave: boolean; clock: boolean; tasks: boolean; meetings: boolean };
  now: number;
}
export function watchAsks(i: WatchAsksInput): WatchAsk[] {
  const out: WatchAsk[] = [];
  const { ask, other } = i;
  if (i.on.ask && ask) out.push({ key: `${ask.why}:${ask.id ?? ''}:${Math.round(ask.at / MIN)}`, kind: ask.why === 'held' && ask.title ? 'held' : 'ask', at: ask.at, until: ask.at + (ask.why === 'held' ? 120 : 30) * MIN, line: ask.title ? said(ask.title) : '', target: ask.id ?? '', ...(ask.say ? { say: ask.say, nr: ask.nr } : {}) });
  if (i.on.leave)
    for (const n of i.notes) if ((n.kind === 'leave' ? n.only : n.kind === 'meeting') && n.clock && n.to) out.push({ key: n.key, kind: 'leave', at: n.at, until: n.until, line: `${n.to.name} at ${at12(n.to.at)}`, target: n.target ?? '', to: before(n.to.name) === n.to.name && RIDES.includes(n.to.name.toLowerCase()) ? `the ${n.to.name.toLowerCase()}` : before(n.to.name), start: n.to.at });
  for (const n of i.notes) if (n.clock && n.name && ((n.kind === 'task' && i.on.tasks) || (n.kind === 'meeting' && !n.to && i.on.meetings))) out.push({ key: n.key, kind: n.kind, at: n.at, until: n.until, line: n.name, target: n.target ?? '', start: n.clock });
  if (i.on.clock && other) out.push({ key: `clock:${other.id}`, kind: 'clock', at: other.end, until: other.end + 10 * MIN, line: other.line, target: '' });
  if (i.on.ask) for (const f of i.films ?? []) out.push({ key: `film:${f.id}:${f.at}`, kind: 'film', at: f.at, until: f.at + 15 * MIN, line: `${f.t}, ${at12(f.at)}`, target: f.id, start: f.at });
  return out.filter((a) => a.until > i.now).sort((a, b) => a.at - b.at).slice(0, 40);
}
