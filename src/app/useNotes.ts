import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { linesFor } from '../content/messages';
import { fillLine, linesOf } from '../content/lines';
import { NO_BLAME, said } from '../content/mentor';
import { LINE_OF, lineNumber } from './mentor/lines';
import { db } from '../data/db';
import { factOf } from '../data/factsRepo';
import { useEventFacts, useEveryDay, useHabitDay, useHiddenName, useLastNight, useSeries, useSpecialDays, useTargets } from '../data/hooks';
import { WALK } from '../data/noteActions';
import { bedtimeAt, outingOf, ruleOf } from '../data/settings';
import { addDays, dayKey, dayStart } from '../rules/day';
import { filmsAndAr } from '../rules/remote';
import { eventKey, isMeeting, wasThere, seriesOf } from '../rules/meetings';
import type { EventPlan } from '../rules/calendar';
import { habitCompletion, HABITS, PAGE_MIN, type HabitId, type HabitState, type HabitTargets } from '../rules/habits';
import { dur, gapTask } from '../rules/mentor';
import { mentorTask } from '../rules/mentorDay';
import { comicNews, forAGap } from '../rules/comics';
import { closesAt, isWorkDay, mins, sleepsFrom } from '../rules/myDay';
import { withPictures } from '../rules/notePicture';
import { morningNotes, NOTES, notesAhead, reminderNote, talkNote, watchAsks, type HabitLeft, type Note, type NoteAsk, type NotesInput, type WatchAsk, type WatchClock } from '../rules/notes';
import { lightAt } from '../rules/sun';
import { istAt, planBedtime, planReminders } from '../rules/notify';
import { dayOff, noNudgeSpans } from '../rules/planTime';
import { flagsFor, movieNightPause, titleOn } from '../rules/specialDays';
import { aboutBoth, plainTitle } from '../rules/onlyMine';
import { whoOfSpecial } from '../rules/who';
import { firstOpenStep, orderedSteps } from '../rules/steps';
import { todayTasks } from '../rules/route';
import { taskDay } from '../rules/tasks';
import type { NotePart } from '../rules/widgets';
import { BUSY } from '../rules/watch';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { useAsking } from './mentor/useAsking';
import { useMentor } from './mentor/useMentor';
import { useUs } from './us/useUs';
import { talkWords, useTalk } from './why/useTalk';

const NAME: Record<HabitId, string> = { walk: 'Walk', pushups: 'Push-ups', plank: 'Plank', read: 'Read' };
const MIN = 60_000;
/** So long the running clock stays on the phone's card after its end, in minutes (LiveModel.OVER). */
const OVER = 60;
const DAY = 24 * 60 * MIN;
const NONE: HabitState = { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };

/** The habits still open, and how long each takes him. */
export function habitsLeft(h: HabitState, targets: HabitTargets, plankS: number): HabitLeft[] {
  const done = habitCompletion(h, targets);
  const min: Record<HabitId, number> = {
    pushups: 3,
    plank: Math.max(1, Math.ceil(plankS / 60)),
    read: Math.max(1, targets.pages - h.pages_read) * PAGE_MIN,
    walk: Math.max(5, Math.ceil((targets.steps - h.steps) / NOTES.steps.aMinute / 5) * 5),
  };
  return HABITS.filter((id) => !done[id]).map((id) => ({ id, label: NAME[id], min: min[id] }));
}

/** Every note ahead, for the phone (rules/notes.ts). It rings by itself, also with the app closed. The laptop's own "Pause nudges" is not the phone's. */
export function useNotes(): () => { notes: NotePart; asks: WatchAsk[]; clock: WatchClock | null } {
  const m = useMentor();
  const { d } = m;
  const a = useAsking(m);
  const { settings } = d;
  const row = useHabitDay(d.day);
  const targets = useTargets(d.day);
  const night = useLastNight();
  const nightRow = useHabitDay(night ?? '');
  const nightTargets = useTargets(night ?? d.day);
  const specialDays = useSpecialDays();
  const everyDay = useEveryDay();
  const series = useSeries();
  const hidden = useHiddenName();
  const { coming } = useUs();
  const facts = useEventFacts();
  const talk = useTalk(d);
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  const pack = useLiveQuery(async () => (await factOf(d.day, 'pack')) ?? (await factOf(addDays(d.day, -1), 'pack')), [d.day], null);
  const gameRunning = useLiveQuery(async () => (await db.game_sessions.filter((s) => !s.deleted_at && !s.ended_at).count()) > 0, [], false);

  // Made only when somebody wants them (useSnapshot.ts).
  return useCallback(() => {
    const now = d.now.getTime();
    const zero = dayStart(d.day, 0).getTime();
    const rule = ruleOf(settings);
    const { asks } = settings;
    const ownRow = (night ? nightRow : row) ?? NONE;
    const ownTargets = night ? nightTargets : targets;
    const left = habitsLeft(ownRow, ownTargets, settings.plankS);
    // A film that was started on the watch is as quiet as a film night of theirs.
    const out = outingOf(settings, now);
    const film = Math.max(movieNightPause(specialDays, now) ?? 0, out?.k === 'film' && !out.paused ? out.ends : 0) || null;
    const sleep = (day: string) => ({ from: sleepsFrom(day, d.hours), to: istAt(addDays(day, 1), d.hours.wake) });
    const dateDay = (day: string) => flagsFor(specialDays, day).dateDay;
    const days = [-1, 0, 1, 2, 3].map((n) => addDays(d.day, n));
    const quiet = [
      ...days.map(sleep),
      ...days.filter(dateDay).map((day) => ({ from: istAt(day, d.hours.wake), to: sleep(day).to })),
      ...noNudgeSpans(d.plans, now, rule),
      ...(film ? [{ from: 0, to: film }] : []),
      ...(settings.goodnightDay === d.evening ? [{ from: 0, to: sleep(d.evening).to }] : []),
    ];

    // What the phone asks by itself: only when nobody answered on the laptop or the watch.
    const wait = asks.laptop || asks.watch ? NOTES.away * MIN : 0;
    const why = a.stands?.why ?? a.next?.why ?? null;
    const since = a.next && (a.due || !a.stands) ? zero + a.next.at * MIN : a.stands ? Date.parse(a.note.at) : null;
    const about = a.stands ? a.stands.id : (a.next?.id ?? (a.next?.why === 'round' ? (d.focus?.task_id ?? null) : null));
    const task = d.tasks.find((t) => t.id === about);
    // The line is the same on the phone, the watch and the laptop.
    const nr = why && since !== null ? lineNumber(theme, LINE_OF[why], a.about, a.line) : 0;
    const say = why ? fillLine(linesOf(theme, LINE_OF[why])[nr], { task: said(task?.title ?? ''), t: dur(d.focus?.planned_min ?? m.clock) }) : '';
    const question: NoteAsk | null =
      asks.on && why && since !== null
        ? { why, id: about, at: since, say, nr, body: why === 'held' ? (task?.hold_line ? `You were at: ${task.hold_line.replace(/[.\s]+$/, '')}.` : 'It is time, as you said.') : why === 'round' && task ? `${dur(d.focus?.planned_min ?? m.clock)} on ${said(task.title)}.` : 'I can show you what fits now.' }
        : null;

    const ask = question && asks.phone ? { ...question, at: question.at + wait } : null;
    const askWatch = question && asks.watch && settings.watchFallback ? question : null;
    // Before each meeting, on every day the calendar was read for; what he ticked is done.
    const wayOf = (p: EventPlan) => settings.travel[seriesOf(p.cal)] ?? 0;
    const meetings: NotesInput['meetings'] = d.calendar.filter((p) => (settings.meetingBuzz || wayOf(p) > 0) && isMeeting(p.cal) && !wasThere(p.cal, facts)).map((p) => ({ id: p.id, key: eventKey(p.cal), title: settings.calendar.hideTitles ? BUSY : p.title, from: Date.parse(p.cal.starts_at), to: Date.parse(p.cal.ends_at), way: wayOf(p) })).filter((x) => x.from > now - 60 * MIN && x.from < now + 3 * DAY);

    const waiting = d.tasks.filter((t) => t.status === 'open' && !t.deleted_at && !t.plan_time && now - Date.parse(t.created_at) >= NOTES.gap.waited * DAY && (taskDay(t) ?? d.day) <= d.day).map((t) => mentorTask(t, { today: d.day, steps: d.steps, slips: m.slips, order: 0 }));
    const small = gapTask(NOTES.gap.small, waiting, m.past);
    // New chapters: after work, and until he sleeps.
    const news = comicNews(series, d.day).map((n) => {
      const { start, end } = d.hours.work;
      const work = settings.myDay && isWorkDay(n.day, d.hours) && mins(end) > mins(start) ? istAt(n.day, end) : 0;
      return { ...n, at: Math.max(istAt(n.day, NOTES.chapters), work), until: sleepsFrom(n.day, d.hours) };
    });
    const list: Note[] = asks.on
      ? notesAhead({
          now, day: d.day, rule, m: m.day, gaps: m.gaps.map(([from, to]) => ({ from, to })), quiet, from: asks.from, inMeetings: !asks.meetings,
          tasks: d.tasks.map((t) => {
            const step = t.plan_day ? firstOpenStep(d.steps, t.id) : null;
            return { ...t, step: step ? { title: step.title, first: orderedSteps(d.steps, t.id)[0]?.id === step.id } : null };
          }),
          running: d.focus?.task_id ?? null,
          plans: d.plans, events: d.calendar, active: a.active, ask, askWatch, meetings, small: small ? { id: small.id, title: small.title, min: small.est } : null, chapter: small ? null : forAGap(series, d.day), news,
          outings: coming.filter((o) => o.table === 'day' && o.leave && (o.time ?? o.stops[0]?.time)).map((o) => ({ id: o.id, title: o.title, day: o.date, at: istAt(o.date, (o.time ?? o.stops.find((s) => s.time)?.time)!), leave: istAt(o.date, o.leave!), travel: o.travel })),
          steps: { have: row?.steps ?? 0, goal: targets.steps }, walked: d.passed.has(WALK),
          closeAt: closesAt(d.evening, d.hours, settings.closeAt), habits: left,
          packMorning: pack, wake: (day) => istAt(day, d.hours.wake), remindPlans: settings.remind.plans,
        })
      : notesAhead({ meetings, now, day: d.day, rule, m: { ...m.day, events: [] }, gaps: [], quiet, from: asks.from, inMeetings: true, tasks: [], running: null, plans: d.plans, outings: [], events: [], active: null, ask: null, small: null, news, steps: { have: 0, goal: 0 }, walked: true, closeAt: null, habits: [], packMorning: pack, wake: (day) => istAt(day, d.hours.wake), remindPlans: settings.remind.plans });

    // What he tries this week, in the morning; and the talk on Sunday.
    const { threeOut, own } = d.helps;
    const mornings = threeOut || own.length
      ? morningNotes({
          now, threeOut, own,
          days: [d.day, addDays(d.day, 1)].filter((day) => !dateDay(day)).map((day) => ({
            day, wake: istAt(day, d.hours.wake), off: !settings.myDay || !isWorkDay(day, d.hours) || !!dayOff(d.plans, istAt(day, '12:00'), rule),
            tasks: todayTasks(d.tasks, day).map((t) => ({ title: t.title, time: t.plan_day === day ? t.plan_time : null })),
          })),
        })
      : [];
    const words = talk && talkWords(talk);
    const sunday = talk && words && !(talk.day === d.evening && settings.goodnightDay === d.evening) ? [talkNote(talk.day, talk.at, words.title, talk.judge ? 'Five minutes, and it is only for you.' : `Want to look at why? ${NO_BLAME}`)] : [];

    const late = linesFor(theme, 'late');
    const bed = planBedtime({
      now, day: d.day, bedtime: settings.remind.bedtime ? bedtimeAt(settings) : null, wake: d.hours.wake, pausedUntil: film, quietDay: dateDay(d.day), busy: noNudgeSpans(d.plans, now, rule),
      night: night ? { day: night, quietDay: dateDay(night), habitsDone: 4 - left.length } : null, habitsDone: 4 - habitsLeft(row ?? NONE, targets, settings.plankS).length, gameRunning,
      title: v.characterName, body: late[Number(d.day.replace(/-/g, '')) % Math.max(1, late.length)] ?? '',
    });
    const special = planReminders({
      now, days: settings.remind.special ? everyDay : [], quiet: settings.quietHours, pausedUntil: film,
      leaves: new Set(settings.remind.plans ? coming.filter((o) => o.table === 'day' && o.leave).map((o) => o.id) : []),
      hushed: (x) => hidden !== null && (aboutBoth(x, hidden) || ((x.kind === 'date_day' || x.kind === 'movie_night') && whoOfSpecial(x, hidden) === 'both')),
      text: { partnerName: d.partner, when: (n) => (n === 0 ? 'Today.' : n === 1 ? 'Tomorrow.' : `In ${n} days.`), title: (x, date) => (hidden === null ? titleOn(x, date, d.partner) : plainTitle(titleOn(x, date, d.partner), hidden)) },
    });
    const all = withPictures([...list, ...mornings, ...sunday, ...[...(bed ? [bed] : []), ...special].map(reminderNote)].sort((x, y) => x.at - y.at), {
      tasks: d.tasks, plans: d.plans, events: d.calendar, outings: coming, partner: d.partner, hidden: hidden !== null, light: (at) => lightAt(at, settings.light),
    });
    const f = d.focus;
    const end = f ? Date.parse(f.started_at) + f.planned_min * MIN : 0;
    const doing = f?.task_id ? d.tasks.find((t) => t.id === f.task_id) : null;
    const { reading } = settings;
    const films = settings.outing?.k === 'film' ? [] : filmsAndAr({ now, day: d.day, rule, my: d.hours, plans: d.plans, specialDays: specialDays.filter((s) => !s.started_at), partner: d.partner }).films;
    return {
      notes: { max: asks.max + d.helps.asks, asked: a.note.at && dayKey(a.note.at, rule) === d.day ? a.note.n : 0, list: all.filter((n) => settings.watchFallback || !n.only).slice(0, 80) },
      asks: watchAsks({
        now, notes: all, on: { ask: asks.on && asks.watch, leave: settings.watch.leave, clock: settings.watch.clock, tasks: settings.watch.tasks, meetings: settings.meetingBuzz },
        ask: why && since !== null ? { why, at: since, id: about, title: task?.title ?? null, say, nr } : null,
        other: reading?.min ? { id: reading.run ?? reading.started_at, line: `${dur(reading.min)} of reading`, end: Date.parse(reading.started_at) + reading.min * MIN } : null,
        films,
      }),
      // After the end the phone's card counts up (LiveModel.kt).
      clock: f && end + OVER * MIN > now ? { id: f.task_id ?? '', line: doing ? said(doing.title) : 'Your book', from: Date.parse(f.started_at), min: f.planned_min } : null,
    };
  }, [m, d, a, facts, series, settings, row, targets, night, nightRow, nightTargets, specialDays, everyDay, hidden, coming, theme, v, pack, gameRunning, talk]);
}
