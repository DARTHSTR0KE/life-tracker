import { NoStepsNotice } from './NoStepsNotice';
import { gameHours } from '../data/gamesRepo';
import { playProgress } from '../rules/media';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Check, Footprints, Gamepad2, Pin, Timer } from 'lucide-react';
import { ListRow, List, RowIcon } from '../components/ListRow';
import { LockHero } from '../components/LockHero';
import { MomentCard } from '../components/MomentCard';
import { Notification, type NotificationAction } from '../components/Notification';
import { Ring, type RingState } from '../components/Ring';
import { SectionTitle } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import { ThemeSwitchButton } from '../components/ThemeToggle';
import ui from '../components/ui.module.css';
import { linesFor, momentLines, pickLine } from '../content/messages';
import { achievementPoints } from '../rules/achievements';
import { openingMoment, yesterdayOf } from '../rules/moments';
import { readPages } from '../data/booksRepo';
import { updateToday, type HabitPatch } from '../data/habitsRepo';
import { useAllSteps, useBalances, useCurrentBook, useGames, useHabitDay, useInventory, useLevel, useNow, useSettings, useStreakInfo, useTasks, useTodayKey } from '../data/hooks';
import { completeTask, toggleStep } from '../data/tasksRepo';
import { RULES } from '../rules/config';
import { habitCompletion } from '../rules/habits';
import { todayNow } from '../rules/panel';
import { levelLabel } from '../theme/layout';
import { money, useLayout, useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { celebrateHabits, celebratePages, celebrateTask } from './moments';
import { HabitRows, NowCard, TodayHero } from './TodayHero';
import { CuteMoments, DateDayHome, MovieNightHome, NextDateDayRow, PlansRow, SpecialDaysRow, TodaysOccasions, useSpecialToday } from './SpecialHome';
import s from './today.module.css';

// Formats the app day (which starts at the day start in Settings, midnight by default), not the calendar date.
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const nf = (n: number) => n.toLocaleString('en-IN');
const SNOOZE_KEY = 'lt-notif-snooze';
const LAST_OPEN_KEY = 'lt-last-open';
const SNOOZE_MIN = 10;

type Habit = 'walk' | 'pushups' | 'plank' | 'read';
const NUDGE_ORDER: readonly Habit[] = ['pushups', 'plank', 'read', 'walk'];

function readLastOpen(): string | null {
  try {
    return localStorage.getItem(LAST_OPEN_KEY);
  } catch {
    return null;
  }
}

function readSnooze(): number {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Stable pseudo-random 0..1 from a string, so the line doesn't change on every render. */
function seeded(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => ((h >>> 0) % 1000) / 1000;
}

export function TodayScreen() {
  const v = useVocab();
  const theme = useThemeStore((st) => st.theme);
  const day = useTodayKey();
  const now = useNow();
  const settings = useSettings();
  const row = useHabitDay(day);
  const { pts } = useBalances();
  const level = useLevel();
  const inv = useInventory();
  const { streak, best, doneCount } = useStreakInfo(day);
  const layout = useLayout();
  const book = useCurrentBook();
  const tasks = useTasks();
  const steps = useAllSteps();
  const playingNow = useGames()
    .filter((g) => g.status === 'playing')
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const report = useFeedback((st) => st.report);
  const moment = useFeedback((st) => st.moment);
  const dismissMoment = useFeedback((st) => st.dismissMoment);
  const special = useSpecialToday();
  const [prompt, setPrompt] = useState<'steps' | 'pages' | null>(null);
  const [snoozedUntil, setSnoozedUntil] = useState(readSnooze);
  const [plank, setPlank] = useState<number | null>(null);
  // Opening moment (Phase 4c): read the last open once, then mark today as opened.
  const [lastOpen] = useState(readLastOpen);
  const [openingDismissed, setOpeningDismissed] = useState(false);
  const yesterday = useHabitDay(yesterdayOf(day));
  useEffect(() => {
    try {
      localStorage.setItem(LAST_OPEN_KEY, day);
    } catch {
      /* fine: the greeting may show again */
    }
  }, [day]);

  const state = row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
  const done = habitCompletion(state, settings.targets);
  // NOW: the task you pinned (panel, task sheet), else the most important task with an open step.
  // Date days hide work (FEATURE-SPECIAL-DAYS): no NOW task, no task nudges.
  const nowItem = special.dateDay ? null : todayNow(tasks, steps, settings.nowPin);
  const nowTitle = nowItem ? (nowItem.step?.title ?? nowItem.task.title) : '';
  const nowSteps = nowItem ? steps.filter((x) => x.task_id === nowItem.task.id) : [];
  const tickNow = async () => {
    if (!nowItem) return;
    if (nowItem.step) report(await toggleStep(nowItem.step.id));
    else {
      const out = await completeTask(nowItem.task.id);
      report(out, { vars: { task: nowItem.task.title } });
      void celebrateTask(nowItem.task.id, nowItem.task.title, out);
    }
  };
  const lvl = levelLabel(theme, level.level);

  /** Apply a change with an Undo that restores the previous values (a reversing ledger row). */
  const change = async (patch: HabitPatch) => {
    const prev = Object.fromEntries(Object.keys(patch).map((k) => [k, state[k as keyof HabitPatch]])) as HabitPatch;
    const out = await updateToday(patch);
    const undo = () => updateToday(prev).then(() => undefined);
    report(out, { undo, vars: { streak } });
    void celebrateHabits(state, { ...state, ...patch }, out, undo);
  };
  const addPages = async (n: number) => {
    if (book) {
      const out = await readPages(book.id, n);
      report(out, { vars: { streak } });
      void celebratePages(n, state, { ...state, pages_read: state.pages_read + n }, out);
    }
    else await change({ pages_read: state.pages_read + n });
  };

  // Plank: optional 60 s timer that ticks the habit when it ends.
  useEffect(() => {
    if (plank === null) return;
    if (plank <= 0) {
      setPlank(null);
      void change({ plank_done: true });
      return;
    }
    const id = setTimeout(() => setPlank(plank - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plank]);

  // The character's notification: the next habit (or the next step) with buttons that do it now.
  const next = NUDGE_ORDER.find((h) => !done[h]);
  const habitAction = (h: Habit): NotificationAction => {
    const name = v.habitShort[h];
    if (h === 'pushups') return { label: fill(v.doneAction, { x: name }), onClick: () => change({ pushups_done: true }) };
    if (h === 'plank') return { label: fill(v.doneAction, { x: name }), onClick: () => change({ plank_done: true }) };
    if (h === 'read') return { label: `+5 pages`, onClick: () => addPages(5) };
    return { label: 'Enter steps', onClick: () => setPrompt('steps') };
  };
  const snoozed = now.getTime() < snoozedUntil;
  const notif = useMemo(() => {
    const vars = { streak, n: moment?.vars.n ?? '', task: next ? v.habitShort[next] : nowTitle };
    if (moment) {
      const p = pickLine(linesFor(theme, moment.moment), [], { ...vars, ...moment.vars }, seeded(`${moment.id}`));
      return p ? { text: p.line, fromMoment: true } : null;
    }
    if (snoozed) return null;
    const m = doneCount === 4 ? 'full_day' : doneCount === 0 && !next ? 'nudge' : doneCount === 0 ? 'morning' : 'nudge';
    const p = pickLine(linesFor(theme, m), [], vars, seeded(`${day}-${m}-${next ?? nowItem?.step?.id ?? nowItem?.task.id ?? ''}`));
    return p ? { text: p.line, fromMoment: false } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment?.id, theme, snoozed, doneCount, next, nowItem?.step?.id, nowItem?.task.id, day, streak]);
  const actions: NotificationAction[] = [];
  if (next) actions.push(habitAction(next));
  else if (nowItem) actions.push({ label: fill(v.doneAction, { x: nowItem.step ? v.nextStep : nowItem.task.title }), onClick: tickNow });
  if (actions.length && !notif?.fromMoment) {
    actions.push({
      label: v.remindLater,
      onClick: () => {
        const until = Date.now() + SNOOZE_MIN * 60_000;
        try {
          localStorage.setItem(SNOOZE_KEY, String(until));
        } catch {
          /* fine: snooze lasts this session */
        }
        setSnoozedUntil(until);
      },
    });
  }

  const rings: { h: Habit; state: RingState; value: number; sub: string; icon?: React.ReactNode; inner?: string; onTap: () => void }[] = [
    {
      h: 'walk',
      state: done.walk ? 'done' : 'progress',
      value: state.steps / settings.targets.steps,
      sub: nf(state.steps),
      icon: <Footprints size={22} strokeWidth={1.8} aria-hidden />,
      inner: `${Math.min(99, Math.round((state.steps / settings.targets.steps) * 100))}%`,
      onTap: () => setPrompt('steps'),
    },
    {
      h: 'pushups',
      state: done.pushups ? 'done' : 'tap',
      value: 0,
      sub: done.pushups ? `+${RULES.habits.pushups.xp} XP` : v.tapWhenDone,
      onTap: () => change({ pushups_done: !done.pushups }),
    },
    {
      h: 'plank',
      state: done.plank ? 'done' : 'tap',
      value: 0,
      sub: done.plank ? `+${RULES.habits.plank.xp} XP` : plank !== null ? `${plank} s` : v.tapWhenDone,
      onTap: () => change({ plank_done: !done.plank }),
    },
    {
      h: 'read',
      state: done.read ? 'done' : 'progress',
      value: state.pages_read / settings.targets.pages,
      sub: `${state.pages_read} of ${settings.targets.pages} pages`,
      icon: <BookOpen size={22} strokeWidth={1.8} aria-hidden />,
      inner: `${state.pages_read}/${settings.targets.pages}`,
      onTap: () => setPrompt('pages'),
    },
  ];

  const opening = openingDismissed || moment
    ? null
    : openingMoment({ lastOpenDay: lastOpen, today: day, now, quiet: settings.quietHours, yesterday: yesterday?.status ?? null });
  const openingLine = opening ? (pickLine(momentLines(theme, opening), [], { streak }, seeded(`${day}-${opening}`))?.line ?? '') : '';

  const bookPct = book?.pages_total ? book.current_page / book.pages_total : 0;

  return (
    <>
      {special.dateDay ? (
        <DateDayHome day={special.dateDay} />
      ) : layout.hero === 'sunset' ? (
      <LockHero>
        <div className={s.top}>
          <ThemeSwitchButton />
        </div>
        <span className={s.date}>{dateFmt.format(new Date(`${day}T12:00:00Z`))}</span>
        <span className={s.streak} aria-label={`${streak} ${v.streakDays}`}>
          {streak}
        </span>
        <span className={s.streakLabel} aria-hidden>
          {v.streakDays}
        </span>
        <Link to="/achievements" className={s.pill} aria-label={`${v.level} ${lvl}, ${money(v, pts)}. Open ${v.titles.achievements}`}>
          <Ring state="progress" value={level.into / level.needed} size={44}>
            <span className={s.levelNum}>{level.level}</span>
          </Ring>
          <span className={s.pillText}>
            <span className={s.pillTitle}>
              {v.level} {lvl}
            </span>
            <span className={s.pillSub}>
              {nf(level.needed - level.into)} XP to {v.level.toLowerCase()} {level.level + 1}
              {inv?.freezes_held ? ` · ${inv.freezes_held} ${inv.freezes_held === 1 ? v.freeze : v.freezes.toLowerCase()}` : ''}
            </span>
          </span>
          <span className={s.pillPts}>
            {money(v, pts)}
          </span>
        </Link>
      </LockHero>
      ) : (
        <TodayHero date={dateFmt.format(new Date(`${day}T12:00:00Z`))} streak={streak} best={best} pts={pts} level={level} levelText={lvl} />
      )}

      <TodaysOccasions days={special.others} />
      {special.movie && <MovieNightHome day={special.movie} />}

      {opening ? (
        <MomentCard
          kind={opening}
          title={opening === 'quiet' ? v.moments.quietTitle : opening === 'welcome_back' ? v.moments.welcomeTitle : undefined}
          line={opening === 'quiet' ? fill(v.moments.quietSub, { t: settings.quietHours.end }) : openingLine}
          note={opening === 'welcome_back' ? fill(v.moments.welcomeBonus, { n: achievementPoints('comeback').toLocaleString('en-IN') }) : opening === 'quiet' ? openingLine : undefined}
          action={
            opening !== 'quiet' && actions[0]
              ? {
                  label: actions[0].label,
                  onClick: () => {
                    setOpeningDismissed(true);
                    actions[0].onClick();
                  },
                }
              : undefined
          }
          onDismiss={() => setOpeningDismissed(true)}
        />
      ) : notif && (
        <div className={s.notif}>
          <Notification text={notif.text} actions={actions} onDismiss={notif.fromMoment ? dismissMoment : undefined} />
        </div>
      )}

      <section className={s.section} aria-labelledby="rings-title">
        <SectionTitle as="h1" title={v.ringsTitle} note={`${doneCount} of 4 done`} />
        <NoStepsNotice />
        {layout.habits === 'rows' ? (
          <HabitRows
            items={rings.map((r) => ({
              key: r.h,
              name: v.habitShort[r.h],
              done: r.state === 'done',
              value: r.h === 'walk' ? nf(state.steps) : r.h === 'read' ? `${state.pages_read} of ${settings.targets.pages}` : r.state === 'done' ? v.doneState : plank !== null && r.h === 'plank' ? `${plank} s` : v.notYet,
              selected: r.h === next,
              label: `${v.habitShort[r.h]}: ${r.state === 'done' ? `${v.doneState}, tap to undo` : r.sub}`,
              pressed: r.h === 'pushups' || r.h === 'plank' ? r.state === 'done' : undefined,
              onTap: r.onTap,
            }))}
          />
        ) : (
        <div className={s.rings}>
          {rings.map((r) => (
            <button
              key={r.h}
              type="button"
              className={r.state === 'done' ? `${s.ringBtn} ${s.ringDone}` : s.ringBtn}
              onClick={r.onTap}
              aria-label={`${v.habitShort[r.h]}: ${r.state === 'done' ? `${v.doneState}, tap to undo` : r.sub}`}
              aria-pressed={r.h === 'pushups' || r.h === 'plank' ? r.state === 'done' : undefined}
            >
              <Ring state={r.state} value={r.value}>
                {layout.hero === 'cover' ? r.inner : r.icon}
              </Ring>
              <span className={s.ringName}>{v.habitShort[r.h]}</span>
              {(layout.habits === 'rings' || r.state !== 'progress') && (
                <span className={`${s.ringSub} ${r.state === 'tap' ? s.ringSubTap : r.state === 'done' ? s.ringSubDone : ''}`}>{r.sub}</span>
              )}
            </button>
          ))}
        </div>
        )}
        <p className={s.rule}>{fill(v.ringRule, { n: RULES.fullDay.pts })}</p>
        {!done.plank && (
          <div className={s.extra}>
            {plank === null ? (
              <button type="button" className={ui.chip} onClick={() => setPlank(60)}>
                <Timer size={16} aria-hidden /> 60 s plank timer
              </button>
            ) : (
              <button type="button" className={`${ui.chip} ${ui.chipOn}`} onClick={() => setPlank(null)} aria-label="Stop plank timer">
                {plank} s · stop
              </button>
            )}
          </div>
        )}
      </section>

      <section className={s.section}>
        {layout.look === 'sharp' && nowItem && (
          <NowCard
            eyebrow={`${fill(v.nowFrom, { box: v.boxes[nowItem.task.quadrant - 1] })}${nowItem.pinned ? ` · ${v.panel.pinned}` : ''}`}
            title={nowItem.task.title}
            sub={nowItem.step ? `${v.stepWord.charAt(0).toUpperCase()}${v.stepWord.slice(1)} ${nowItem.index + 1} of ${nowSteps.length}: ${nowItem.step.title}` : v.tapWhenDone}
            progress={nowSteps.length ? nowSteps.filter((x) => x.done).length / nowSteps.length : 0}
            to={`/tasks?task=${encodeURIComponent(nowItem.task.id)}`}
            action={
              <button type="button" className={s.nowTick} aria-label={nowItem.step ? `Tick ${v.stepWord}: ${nowTitle}` : `${v.done}: ${nowTitle}`} onClick={tickNow}>
                <Check size={20} strokeWidth={2.4} aria-hidden />
              </button>
            }
          />
        )}
        <List>
          {layout.look === 'soft' && nowItem && (
            <ListRow
              leading={
                <RowIcon tone={`q${nowItem.task.quadrant}` as 'q1'} shape={layout.rowIcon}>
                  {nowItem.step ? <span className={s.stepNo}>{nowItem.index + 1}</span> : <Pin size={18} strokeWidth={2.2} aria-hidden />}
                </RowIcon>
              }
              title={nowTitle}
              value={nowItem.step?.est_min ? `${nowItem.step.est_min} min` : undefined}
              sub={`${nowItem.step ? `${v.nextStep} · ${nowItem.task.title}` : v.boxes[nowItem.task.quadrant - 1]}${nowItem.pinned ? ` · ${v.panel.pinned}` : ''}`}
              to={`/tasks?task=${encodeURIComponent(nowItem.task.id)}`}
              trailing={
                <button type="button" className={s.tickBtn} aria-label={nowItem.step ? `Tick ${v.stepWord}: ${nowTitle}` : `${v.done}: ${nowTitle}`} onClick={tickNow}>
                  <Check size={20} strokeWidth={2.4} aria-hidden />
                </button>
              }
            />
          )}
          <ListRow
            leading={
              <RowIcon tone="warm">
                <Gamepad2 size={22} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={playingNow.length ? playingNow.map((g) => g.title).join(' · ') : v.games.addGame}
            sub={
              playingNow.length === 1
                ? playProgress(playingNow[0].hours_logged, gameHours(playingNow[0])).line
                : playingNow.length > 1
                  ? `${playingNow.length} games playing`
                  : v.titles.games
            }
            to="/games"
          />
          <ListRow
            leading={
              <RowIcon tone="cool">
                <BookOpen size={22} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={book ? book.title : 'No book on the go'}
            value={book ? (book.pages_total ? `p. ${book.current_page} of ${book.pages_total}` : `p. ${book.current_page}`) : undefined}
            sub={book ? undefined : v.books.addBook}
            progress={book?.pages_total ? bookPct : undefined}
            to="/books"
          />
          <NextDateDayRow />
          <PlansRow />
          <SpecialDaysRow />
        </List>
      </section>

      <CuteMoments blocked={!!opening || !!moment} habitsDone={doneCount} />

      <NumberSheet
        open={prompt !== null}
        title={prompt === 'steps' ? 'Steps today' : 'Pages read today'}
        initial={prompt === 'steps' ? state.steps : state.pages_read}
        onClose={() => setPrompt(null)}
        onSave={(n) => change(prompt === 'steps' ? { steps: n } : { pages_read: n })}
        quick={prompt === 'pages' ? [{ label: '+1', run: () => addPages(1) }, { label: '+5', run: () => addPages(5) }] : undefined}
      />
    </>
  );
}

export function NumberSheet({
  open,
  title,
  initial,
  onClose,
  onSave,
  quick,
  label = 'Save',
}: {
  open: boolean;
  title: string;
  initial: number;
  onClose: () => void;
  onSave: (n: number) => void;
  quick?: { label: string; run: () => void }[];
  label?: string;
}) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setText(String(initial || ''));
  }, [open, initial]);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(text.replace(/[^\d]/g, ''));
          if (Number.isFinite(n)) onSave(n);
          onClose();
        }}
      >
        {quick && (
          <div className={ui.chips}>
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                className={ui.chip}
                onClick={() => {
                  q.run();
                  onClose();
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
        )}
        <input className={ui.input} inputMode="numeric" autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label={title} />
        <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`}>
          {label}
        </button>
      </form>
    </Sheet>
  );
}
