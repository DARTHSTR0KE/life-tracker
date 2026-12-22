import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CalendarHeart, Heart, Plus } from 'lucide-react';
import { CoupleScene, type CoupleScene as Scene } from '../components/CoupleScene';
import { ListRow, RowIcon } from '../components/ListRow';
import ui from '../components/ui.module.css';
import type { SpecialDay } from '../data/db';
import { useNow, usePlans, useSettings, useSpecialDays, useTasks, useTodayKey } from '../data/hooks';
import { nextDateDayCard, planWhen, plansOn, upcomingPlans } from '../rules/plans';
import { PlanSheet } from './PlanSheet';
import { NOTHING } from '../data/outcome';
import { clearTheDay, setMovieTime, startMovieNight, stopMovieNight, unclearTheDay } from '../data/specialDaysRepo';
import { CUTE_MOMENT_MS, cuteMomentNow, type CuteMoment } from '../rules/cuteMoments';
import { istClock } from '../rules/day';
import { partnerName } from '../rules/partner';
import { clearedTo, clock12, currentStop, daysTogether, flagsFor, jobsDueOn, MOVIE_PAUSE_MIN, onDate, titleOn, upcoming } from '../rules/specialDays';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { useFeedback } from './feedback';
import { SpecialDaySheet } from './SpecialDaySheet';
import { whenWords } from './SpecialDaysScreen';
import s from './specialHome.module.css';

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const hm = (d: Date) => {
  const c = istClock(d);
  return `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`;
};

/** What today is, for Today: the date day and movie night rows (if any) and the flags. */
export function useSpecialToday() {
  const days = useSpecialDays();
  const day = useTodayKey();
  const on = onDate(days, day);
  return {
    days,
    flags: flagsFor(days, day),
    dateDay: on.find((d) => d.kind === 'date_day') ?? null,
    movie: on.find((d) => d.kind === 'movie_night') ?? null,
    others: on.filter((d) => d.kind !== 'date_day' && d.kind !== 'movie_night'),
  };
}

// Tap the couple to play the next scene (FEATURE-SPECIAL-DAYS "The couple").
const DATE_CYCLE: Scene[] = ['date', 'highfive', 'selfie', 'dance'];

/** The date-day home (PairDate): the couple, "N days together", the plan, work hidden. */
export function DateDayHome({ day }: { day: SpecialDay }) {
  const theme = useThemeStore((st) => st.theme);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const today = useTodayKey();
  const days = useSpecialDays();
  const tasks = useTasks();
  const report = useFeedback((st) => st.report);
  const v = useVocab();
  const now = useNow(60_000);
  const [n, setN] = useState(0);
  const together = daysTogether(days, today);
  const idx = currentStop(day.plan, hm(now));
  const jobs = jobsDueOn(tasks, today);
  const evening = istClock(now).hour >= 20;
  const scene: Scene = n === 0 && evening ? 'evening' : DATE_CYCLE[n % DATE_CYCLE.length];
  const title = titleOn(day, today, partner);
  return (
    <section className={s.home} aria-label="Date day">
      <div className={s.head}>
        <span className={s.date}>{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(at(today))}</span>
        <span className={s.badge}>Date day</span>
      </div>
      <button type="button" className={s.sceneBtn} onClick={() => setN(n + 1)} aria-label="Play the next couple scene">
        <CoupleScene theme={theme} scene={scene} label={`You and ${partner}`} size={200} />
      </button>
      <h1 className={s.title}>{title}</h1>
      <p className={s.sub}>
        All day{together !== null ? ` · ${together.toLocaleString('en-IN')} ${together === 1 ? 'day' : 'days'} together` : ''}
      </p>
      <div className={s.planHead}>
        <h2 className={s.label}>Today’s plan</h2>
        <Link to={`/special/${day.id}/plan`} className={ui.btn}>
          Edit
        </Link>
      </div>
      {day.plan.length === 0 ? (
        <p className={ui.faint}>No stops planned. Go where the day takes you.</p>
      ) : (
        <ol className={s.plan}>
          {day.plan.map((p, i) => (
            <li key={p.id} className={i === idx ? s.now : undefined} aria-current={i === idx ? 'step' : undefined}>
              <span className={s.time}>{p.time ? clock12(p.time) : ''}</span>
              <span>
                {p.title}
                {p.place ? <span className={s.place}> · {p.place}</span> : null}
                {i === idx && <span className={s.nowTag}> · now</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      {jobs.length > 0 && (
        <button
          type="button"
          className={`${ui.btn} ${ui.ghost}`}
          onClick={async () => {
            const moved = await clearTheDay(today);
            report(NOTHING, { undo: () => unclearTheDay(today, moved) });
          }}
        >
          {jobs.length} {jobs.length === 1 ? v.special.job : v.special.jobs} still set for today · move to {WEEKDAY.format(at(clearedTo(today)))}
        </button>
      )}
      <p className={s.note}>Work is hidden today. Habits still count, gently.</p>
    </section>
  );
}

/** The movie-night card (PairMovie): the film and time, Start (pauses reminders for 3 h), Change time. */
export function MovieNightHome({ day }: { day: SpecialDay }) {
  const theme = useThemeStore((st) => st.theme);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const now = useNow(30_000);
  const [editing, setEditing] = useState(false);
  const time = day.time ?? '21:00';
  const startedMs = day.started_at ? Date.parse(day.started_at) : null;
  const on = startedMs !== null && now.getTime() < startedMs + MOVIE_PAUSE_MIN * 60_000;
  const until = on ? hm(new Date(startedMs + MOVIE_PAUSE_MIN * 60_000)) : null;
  return (
    <section className={`${s.home} ${s.movie}`} aria-label="Movie night">
      <div className={s.head}>
        <span className={s.date}>{day.film ? `${day.film} · ${clock12(time)}` : clock12(time)}</span>
        <span className={s.badge}>Movie night</span>
      </div>
      <CoupleScene theme={theme} scene="movie" partnerName={partner} label={`You and ${partner} on a call, popcorn in hand`} size={150} height={200} />
      <h1 className={s.title}>Virtual movie night</h1>
      <p className={s.sub} aria-live="polite">
        {on ? `On now. Reminders are paused until ${clock12(until!)}.` : `With ${partner}, ${clock12(time)} tonight. Reminders pause for 3 hours when you press start.`}
      </p>
      <div className={s.actions}>
        {on ? (
          <button type="button" className={`${ui.btn} ${ui.big}`} onClick={() => void stopMovieNight(day.id)}>
            End movie night
          </button>
        ) : (
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.big}`} onClick={() => void startMovieNight(day.id)}>
            Start movie night
          </button>
        )}
        {editing ? (
          <form
            className={s.timeForm}
            onSubmit={(e) => {
              e.preventDefault();
              const t = String(new FormData(e.currentTarget).get('t') ?? '');
              if (/^\d{2}:\d{2}$/.test(t)) void setMovieTime(day.id, t);
              setEditing(false);
            }}
          >
            <input name="t" type="time" className={ui.input} defaultValue={time} aria-label="Movie night time" autoFocus />
            <button type="submit" className={ui.btn}>
              Save
            </button>
          </form>
        ) : (
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setEditing(true)}>
            Change time
          </button>
        )}
      </div>
    </section>
  );
}

/** Today's list row: the next special day, with a quick "+" to add one. */
export function SpecialDaysRow() {
  const days = useSpecialDays();
  const today = useTodayKey();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const [adding, setAdding] = useState(false);
  const next = upcoming(days, today, partner)[0];
  return (
    <>
      <ListRow
        leading={
          <RowIcon tone="warm">
            <CalendarHeart size={22} strokeWidth={2} aria-hidden />
          </RowIcon>
        }
        title={next ? next.title : 'Special days'}
        sub={next ? whenWords(next.inDays, next.date).replace(/^./, (c) => c.toUpperCase()) : 'Birthdays, date days and movie nights'}
        to="/special"
        trailing={
          <button type="button" className={s.plus} aria-label="Add a special day" onClick={() => setAdding(true)}>
            <Plus size={20} strokeWidth={2.4} aria-hidden />
          </button>
        }
      />
      <SpecialDaySheet open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

/**
 * Today's "Next date day" card: the day and a countdown, or, with none planned, "Add next date
 * day" with the coming Sunday filled in.
 */
export function NextDateDayRow() {
  const days = useSpecialDays();
  const today = useTodayKey();
  const partner = partnerName(useSettings().partnerName);
  const [adding, setAdding] = useState(false);
  const card = nextDateDayCard(days, today, partner);
  const longDay = (d: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  const count = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`);
  return (
    <>
      <ListRow
        leading={
          <RowIcon tone="warm">
            <Heart size={22} strokeWidth={2} aria-hidden />
          </RowIcon>
        }
        title={card.kind === 'next' ? `Next date day · ${count(card.inDays)}` : 'Add next date day'}
        sub={card.kind === 'next' ? `${longDay(card.date)} · ${card.title}` : `How about ${longDay(card.date)}?`}
        to={card.kind === 'next' ? `/special/${card.id}/plan` : undefined}
        onClick={card.kind === 'suggest' ? () => setAdding(true) : undefined}
      />
      <SpecialDaySheet open={adding} initialKind="date_day" initialDate={card.date} onClose={() => setAdding(false)} />
    </>
  );
}

/** Plans on Today: what's on now or next, and a quick "+". */
export function PlansRow() {
  const plans = usePlans();
  const today = useTodayKey();
  const [adding, setAdding] = useState(false);
  const now = plansOn(plans, today);
  const next = upcomingPlans(plans, today);
  const first = now[0] ?? next[0];
  const sub = !first
    ? 'Trips and events, with a month view'
    : now.length > 1
      ? `Today: ${now.map((p) => p.title).join(', ')}`
      : `${now.length ? 'Today · ' : ''}${planWhen(first)}`;
  return (
    <>
      <ListRow
        leading={
          <RowIcon>
            <CalendarDays size={22} strokeWidth={2} aria-hidden />
          </RowIcon>
        }
        title={first ? first.title : 'Plans'}
        sub={sub}
        to="/plans"
        trailing={
          <button type="button" className={s.plus} aria-label="Add a plan" onClick={() => setAdding(true)}>
            <Plus size={20} strokeWidth={2.4} aria-hidden />
          </button>
        }
      />
      <PlanSheet open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

/** Birthdays and anniversaries today, as a warm line under the hero. */
export function TodaysOccasions({ days }: { days: readonly SpecialDay[] }) {
  const today = useTodayKey();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  if (!days.length) return null;
  return (
    <p className={s.occasions}>
      <CalendarHeart size={16} aria-hidden /> Today: {days.map((d) => titleOn(d, today, partner)).join(' · ')}
    </p>
  );
}

const CUTE_KEY = 'lt-cute-moments';
function shownOn(day: string): number {
  try {
    const v = JSON.parse(localStorage.getItem(CUTE_KEY) ?? '{}') as { day?: string; n?: number };
    return v.day === day ? (v.n ?? 0) : 0;
  } catch {
    return 0;
  }
}
function markShown(day: string) {
  try {
    localStorage.setItem(CUTE_KEY, JSON.stringify({ day, n: shownOn(day) + 1 }));
  } catch {
    /* fine: it may show once more */
  }
}

const MOMENT_WORDS: Record<CuteMoment, string> = {
  highfive: 'High five!',
  selfie: 'Selfie time',
  dance: 'A slow dance',
  flower: 'A flower for you',
  peekaboo: 'Peek-a-boo',
  twirl: 'A little twirl',
};

/** A random cute moment with the couple (about 4 s, tap to skip). */
export function CuteMoments({ blocked, habitsDone }: { blocked: boolean; habitsDone: number }) {
  const theme = useThemeStore((st) => st.theme);
  const settings = useSettings();
  const { flags } = useSpecialToday();
  const day = useTodayKey();
  const now = useNow(60_000);
  const [playing, setPlaying] = useState<CuteMoment | null>(null);
  const partner = partnerName(settings.partnerName);
  const next = playing
    ? null
    : cuteMomentNow({
        day,
        now,
        enabled: settings.cuteMoments,
        partnerSet: settings.partnerName.trim().length > 0,
        dateDay: !!flags.dateDay,
        movieNight: !!flags.movieNight,
        quiet: settings.quietHours,
        reminderShowing: blocked,
        shownToday: shownOn(day),
        habitsDone,
      });
  useEffect(() => {
    if (!next || document.visibilityState !== 'visible') return;
    markShown(day);
    setPlaying(next);
  }, [next, day]);
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => setPlaying(null), CUTE_MOMENT_MS);
    return () => clearTimeout(id);
  }, [playing]);
  if (!playing) return null;
  return (
    <button type="button" className={s.cute} onClick={() => setPlaying(null)} aria-label={`${MOMENT_WORDS[playing]} Tap to close.`}>
      <CoupleScene theme={theme} scene={playing === 'dance' ? 'dance' : playing} label={`You and ${partner}: ${MOMENT_WORDS[playing]}`} size={150} height={200} />
      <span className={s.cuteText} aria-live="polite">
        {MOMENT_WORDS[playing]}
      </span>
    </button>
  );
}

/** The desktop panel on date days and movie nights: the couple, tap for the next scene. */
export function PanelCouple() {
  const theme = useThemeStore((st) => st.theme);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const today = useTodayKey();
  const { dateDay, movie } = useSpecialToday();
  const [n, setN] = useState(0);
  const day = dateDay ?? movie;
  if (!day) return null;
  const scene: Scene = movie && !dateDay ? 'movie' : DATE_CYCLE[n % DATE_CYCLE.length];
  return (
    <button type="button" className={s.sceneBtn} onClick={() => setN(n + 1)} aria-label={`${titleOn(day, today, partner)}. Tap for the next couple scene`}>
      <CoupleScene theme={theme} scene={scene} partnerName={partner} label={titleOn(day, today, partner)} size={110} height={140} />
    </button>
  );
}
