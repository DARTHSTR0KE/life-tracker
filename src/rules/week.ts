// "Your week": where the last seven days went, and what got in the way.
import { withoutComics } from './comics';
import { addDays, dayKey, type DayRule } from './day';
import { planSpan, type TimedPlan } from './planTime';
import { SLIP_REASONS, type SlipReason } from './slips';
import { onDate, type SpecialDayData } from './specialDays';
import { sessionMinutes, type TimedSession } from './time';
import { forBoth, whoOfPlan, whoOfSpecial, type Who } from './who';

/** Only for the bars: how long a page takes, a day out for two, a movie night, and a day of a trip. */
const PAGE_MIN = 2;
const DATE_DAY_MIN = 6 * 60;
const MOVIE_MIN = 3 * 60;
const WHOLE_DAY_MIN = 8 * 60;
const MIN = 60_000;

/** Minutes of a day. */
export interface WeekDay {
  day: string;
  work: number;
  play: number;
  together: number;
}
export const lastSevenDays = (today: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

interface Input {
  today: string;
  now: number;
  rule?: DayRule;
  partner: string;
  sessions: readonly TimedSession[];
  games: readonly { started_at: string; ended_at: string | null; minutes: number | null }[];
  logs: readonly { day: string; pages: number }[];
  /** Chapters of manga and comics: about a minute a page, and not pages of a book. */
  comics?: readonly { day: string; pages: number }[];
  plans: readonly (TimedPlan & { who?: Who | null; quiet?: true })[];
  special: readonly (SpecialDayData & { who?: Who | null; quiet?: true })[];
}

export function weekHours(i: Input): WeekDay[] {
  const days = lastSevenDays(i.today).map((day): WeekDay => ({ day, work: 0, play: 0, together: 0 }));
  const on = (day: string) => days.find((d) => d.day === day);
  for (const s of i.sessions) {
    const d = on(dayKey(s.started_at, i.rule));
    if (d) d.work += sessionMinutes(s, i.now);
  }
  for (const g of i.games) {
    const d = g.minutes && on(dayKey(g.started_at, i.rule));
    if (d) d.play += g.minutes!;
  }
  for (const c of i.comics ?? []) {
    const d = on(c.day);
    if (d) d.play += c.pages;
  }
  for (const l of withoutComics(i.logs, i.comics ?? [])) {
    const d = on(l.day);
    if (d) d.play += l.pages * PAGE_MIN;
  }
  for (const p of i.plans) {
    if (p.event || !forBoth(whoOfPlan(p, i.partner), p)) continue;
    const span = planSpan(p, i.rule);
    if (p.time && span.first === span.last) {
      const d = on(span.first);
      if (d) d.together += Math.max(0, Math.round((Math.min(span.to, i.now) - span.from) / MIN));
    } else for (const d of days) if (d.day >= span.first && d.day <= span.last) d.together += WHOLE_DAY_MIN;
  }
  for (const d of days)
    for (const s of onDate(i.special, d.day)) {
      const min = !forBoth(whoOfSpecial(s, i.partner), s) ? 0 : s.kind === 'date_day' ? DATE_DAY_MIN : s.kind === 'movie_night' ? MOVIE_MIN : 0;
      // The plan of a date day is often written down too: that is the same day out.
      if (d.day < i.today) d.together = Math.max(d.together, min);
    }
  return days;
}

/** "32 hours of work, 11 together"; `word`: "out" while only his own things show. */
export function weekWords(week: readonly WeekDay[], word = 'together'): string {
  const hours = (of: 'work' | 'together') => Math.round(week.reduce((n, d) => n + d[of], 0) / 60);
  const [work, together] = [hours('work'), hours('together')];
  const said = (n: number) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
  if (!work && !together) return 'A quiet week';
  if (!work) return `${said(together)} ${word}`;
  return `${said(work)} of work${together ? `, ${together} ${word}` : ''}`;
}

/** How often each reason was tapped on these days. */
export function slipCounts(slips: readonly { day: string; reason: SlipReason | null }[], days: readonly string[]): { code: SlipReason; words: string; n: number }[] {
  return SLIP_REASONS.map(({ code, words }) => ({ code, words, n: slips.filter((s) => s.reason === code && days.includes(s.day)).length }))
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n);
}
