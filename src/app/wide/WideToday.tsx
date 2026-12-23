import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Bar, Btn, cx, Heading, SectionHead, TextLink, Tick } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { useFeedbackBlocked } from '../feedback';
import type { Task } from '../../data/db';
import { useNotes, usePlans, useStreakInfo } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { daysBetween } from '../../rules/day';
import { comingPlans, LINE_DAYS, planSpan } from '../../rules/planTime';
import { RULES } from '../../rules/config';
import { aboutTime } from '../../rules/route';
import { titleOn } from '../../rules/specialDays';
import { extendFocus, keepForLater } from '../../data/tasksRepo';
import { ClearDateDay } from '../ClearDateDay';
import { EmptyNow } from '../DayRoute';
import { FromBefore } from '../FromBefore';
import { Dial } from '../Dial';
import { HabitRow } from '../Habits';
import { lastList } from '../NewTaskSheet';
import { offerPlan } from '../PlanDay';
import { PlanCard } from '../plans/PlanCard';
import { inDays, planNote } from '../plans/planText';
import { clearReminder, RoSays, useReminderDue } from '../RoSays';
import { Cover } from '../shelf/Cover';
import { itemProgress, useShelf, hrs } from '../shelf/useShelf';
import { gameHours } from '../../data/gamesRepo';
import { MOMENT_WORDS, useCuteMoment } from '../useCuteMoment';
import type { useTodaySheets } from '../TodayScreen';
import { useTaskActions } from '../useTaskActions';
import { useThemeStore } from '../../theme/themeStore';
import { fullDay, shortWhen, type Day } from '../useDay';
import { headline } from '../us/UsParts';
import { useUs } from '../us/useUs';
import type { World } from '../useWorld';
import { WorldScene } from '../WorldScene';
import { MyDayAsk } from '../settings/MyDayAsk';
import { DayLine, dayRange, lineAt } from './DayLine';
import { typing } from './keys';
import css from './wideToday.module.css';

const NOTES = 5;

/** Today on the laptop: the scene is the day, then now, the rest and what is coming. */
export function WideToday({ d, world, sheets }: { d: Day; world: World; sheets: ReturnType<typeof useTodaySheets> }) {
  const navigate = useNavigate();
  const theme = useThemeStore((s) => s.theme);
  const { doneCount } = useStreakInfo(d.day);
  const blocked = useFeedbackBlocked();
  const due = useReminderDue(d.now);
  const [asked, setAsked] = useState(false);
  const cute = useCuteMoment({ dateDay: !!d.dateDay, movieNight: !!d.movie, blocked: blocked || asked, habitsDone: doneCount });
  const range = dayRange(d);
  // The line has 36 px of room on both sides of the scene.
  const at = lineAt(d.dayMin, range);
  const couple = ['date', 'movie', 'movie_apart', 'ready', 'plan'].includes(world.activity);
  const activity = cute.moment ? 'visit' : couple ? world.activity : 'walk';
  return (
    <div className={css.page}>
      <header className={css.scene}>
        <WorldScene world={world} activity={activity} at={couple ? 0.5 : 0.027 + at * 0.946} h={couple ? 185 : 205} viewH={350} top={theme === 'skyline' ? 28 : 44} />
        <div className={ui.scrim} />
        <button type="button" className={css.ro} style={{ left: `${couple ? 50 : (0.027 + at * 0.946) * 100}%` }} onClick={() => (cute.moment ? cute.skip() : setAsked(!asked))} aria-label="Ro: what now?" />
        <div className={css.head}>
          <Heading as="h1" size="screen" className={cx(css.day, ui.shade)}>
            {fullDay(d.day)}
          </Heading>
          <p className={ui.shade}>{cute.moment ? MOMENT_WORDS[cute.moment] : d.summary}</p>
          {d.others.length > 0 && <p className={ui.shade}>{d.others.map((o) => titleOn(o, d.day, d.partner)).join(', ')}</p>}
        </div>
        <div className={css.says} style={at < 0.45 ? { right: 36 } : { left: 36 }}>
          <RoSays
            d={d}
            asked={asked || due}
            onClose={() => {
              setAsked(false);
              clearReminder();
            }}
            onPlan={!d.dateDay && offerPlan(d) ? () => navigate('/plan') : undefined}
          />
        </div>
      </header>
      <DayLine d={d} range={range} onOpenTask={sheets.openTask} onOpenStop={sheets.openStop} />
      <div className={css.cols}>
        <NowColumn d={d} sheets={sheets} />
        <div>
          <MyDayAsk />
          <Heading>Every day</Heading>
          <div className={css.habits}>
            <HabitRow size={48} />
          </div>
          <Soon d={d} onOpen={sheets.openPlan} />
          <Whenever d={d} onOpen={sheets.openTask} onOpenStop={sheets.openStop} />
          <FromBefore tasks={d.before} steps={d.steps} today={d.day} onOpen={sheets.openTask} />
          <ToSort />
        </div>
        <SideColumn world={world} />
      </div>
      {sheets.view}
    </div>
  );
}

function NowColumn({ d, sheets }: { d: Day; sheets: ReturnType<typeof useTodaySheets> }) {
  const task = d.route.now;
  const card = d.card && !d.dateDay ? <PlanCard m={d.card} now={d.now} onEdit={sheets.openPlan} /> : null;
  if (card)
    return (
      <div className={css.withPlan}>
        {card}
        {task && <NowTask d={d} task={task} sheets={sheets} />}
      </div>
    );
  if (task) return <NowTask d={d} task={task} sheets={sheets} />;
  return (
      <div>
        <EmptyNow d={d} onAdd={sheets.add} />
        {d.dateDay && <ClearDateDay d={d} />}
      </div>
  );
}

function NowTask({ d, task, sheets }: { d: Day; task: Task; sheets: ReturnType<typeof useTodaySheets> }) {
  const act = useTaskActions();
  const steps = d.nowSteps;
  const done = steps.filter((s) => s.done).length;
  const paused = d.settings.focusPaused?.taskId === task.id ? d.settings.focusPaused : null;
  return (
    <section className={cx(ui.card, ui.main, css.now)} aria-label="Now">
      <div className={css.nowTop}>
        <Dial planned={d.running?.planned_min ?? paused?.leftMin ?? d.settings.focusMin} startedAt={d.running?.started_at ?? null} size={176} />
        <div className={ui.grow}>
          <p className={css.until}>{d.until ? `Now, until ${d.until}` : 'Now'}</p>
          <button type="button" className={css.nowTitle} onClick={() => sheets.openTask(task.id)} aria-label={`Open ${task.title}`}>
            <Heading as="span" size="title">
              {task.title}
            </Heading>
          </button>
          {steps.length > 0 && <Bar value={done / steps.length} label={`${done} of ${steps.length} steps done`} />}
          <div className={css.nowBtns}>
            {d.running ? (
              <Btn ghost size="mid" onClick={() => void act.pause(d.running!.id)}>
                Pause
              </Btn>
            ) : (
              <Btn size="mid" icon="play" ghost={!!paused} onClick={() => void act.startHere(task)}>
                {paused ? 'Go on' : 'Start'}
              </Btn>
            )}
            {d.step ? (
              <Btn size="mid" icon="tick" ghost={!d.running && !paused} onClick={() => void act.tickStep(d.step!.id)}>
                Step done
              </Btn>
            ) : (
              <Btn size="mid" icon="tick" ghost={!d.running && !paused} onClick={() => void act.done(task)}>
                Done
              </Btn>
            )}
          </div>
        </div>
      </div>
      {steps.length > 0 && (
        <ul className={css.steps}>
          {steps.map((s) => (
            <li key={s.id} className={cx(s.done && css.stepDone, s.id === d.step?.id && css.stepNow)}>
              <Tick size={24} done={s.done} label={s.title} onChange={() => void act.tickStep(s.id)} />
              <span className={ui.grow}>{s.title}</span>
              {s.est_min && !s.done && <span className={ui.faint}>{s.est_min} min</span>}
            </li>
          ))}
        </ul>
      )}
      <div className={css.nowMore}>
        {d.running && (
          <TextLink quiet onClick={() => void extendFocus(d.running!.id)}>
            10 more minutes
          </TextLink>
        )}
        <TextLink quiet onClick={() => sheets.openTask(task.id)}>
          Break it up
        </TextLink>
        {(d.running || paused) && (
          <TextLink quiet onClick={() => void keepForLater(task.id)}>
            Keep for later
          </TextLink>
        )}
        <TextLink quiet to={`/focus/${task.id}`}>
          Only this
        </TextLink>
      </div>
    </section>
  );
}

function Whenever({ d, onOpen, onOpenStop }: { d: Day; onOpen: (id: string) => void; onOpenStop: ReturnType<typeof useTodaySheets>['openStop'] }) {
  const act = useTaskActions();
  const mins = d.route.whenever.reduce((n, s) => n + (s.task?.estimate_min ?? 0), 0);
  const wrap = d.wrapUp;
  if (!d.route.whenever.length && !wrap && !d.waits.length) return null;
  return (
    <section className={css.block}>
      {(d.route.whenever.length > 0 || wrap) && <SectionHead title="Whenever" note={aboutTime(mins || null)} />}
      <ul className={css.rows}>
        {d.route.whenever.map((s) => (
          <li key={s.id}>
            {s.task && <Tick done={false} label={s.title} onChange={() => void act.done(s.task!)} />}
            <button type="button" className={css.rowOpen} onClick={() => (s.task ? onOpen(s.task.id) : onOpenStop(s))}>
              <span className={css.name}>{s.title}</span>
              {s.task?.estimate_min ? <span className={ui.faint}>{s.task.estimate_min} min</span> : null}
            </button>
            {s.task && <span className={ui.points}>+{RULES.tasks.byQuadrant[s.task.quadrant].pts}</span>}
          </li>
        ))}
        {wrap && (
          <li>
            <Link to="/goodnight" className={css.rowOpen}>
              <span className={css.name}>Wrap up the day</span>
            </Link>
            <Icon name="moon" size={18} />
          </li>
        )}
      </ul>
      {d.waits.length > 0 && (
        <>
          <SectionHead title="The rest can wait" />
          <ul className={css.rows}>
            {d.waits.map((t) => (
              <li key={t.id}>
                <Tick done={false} label={t.title} onChange={() => void act.done(t)} />
                <button type="button" className={css.rowOpen} onClick={() => onOpen(t.id)}>
                  <span className={css.name}>{t.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

const SOON = 3;
/** Plans of the coming week, quietly. */
function Soon({ d, onOpen }: { d: Day; onOpen: (p: { id: string }) => void }) {
  const rule = ruleOf(d.settings);
  const soon = comingPlans(usePlans(), d.now, rule)
    .map((p) => ({ p, n: daysBetween(d.day, planSpan(p, rule).first) }))
    .filter(({ p, n }) => n > 0 && n <= LINE_DAYS && !p.repeat_weekly && p.id !== d.card?.plan.id)
    .slice(0, SOON);
  if (!soon.length) return null;
  return (
    <section className={css.block}>
      <SectionHead title="Coming up" action={<TextLink to="/us/plans">All plans</TextLink>} />
      <ul className={css.rows}>
        {soon.map(({ p, n }) => (
          <li key={p.id}>
            <button type="button" className={css.rowOpen} onClick={() => onOpen(p)}>
              <span className={css.name}>{p.title}</span>
              <span className={ui.faint}>{planNote(p, d.day, rule)}</span>
            </button>
            <span className={ui.faint}>{inDays(n)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Notes to sort: T today, W this week, S someday, for the one you point at (or the first). */
function ToSort() {
  const notes = [...useNotes()].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const act = useTaskActions();
  const [on, setOn] = useState<string | null>(null);
  const target = notes.find((n) => n.id === on) ?? notes[0];
  useEffect(() => {
    if (!target) return;
    const key = (e: KeyboardEvent) => {
      if (typing(e)) return;
      const place = { t: 'matters', w: 'week', s: 'someday' }[e.key.toLowerCase()] as 'matters' | 'week' | 'someday' | undefined;
      if (!place) return;
      e.preventDefault();
      void act.sort(target.id, place, lastList());
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [target, act]);
  if (!notes.length) return null;
  return (
    <section className={css.block}>
      <SectionHead title="To sort" note="T today, S someday" />
      <ul className={css.notes}>
        {notes.slice(0, NOTES).map((n) => (
          <li key={n.id} className={n.id === target.id ? css.noteOn : undefined} onMouseEnter={() => setOn(n.id)} onFocus={() => setOn(n.id)}>
            <span className={cx(ui.grow, ui.cut)}>{n.text}</span>
            <button type="button" className={css.key} aria-label={`${n.text}: today`} onClick={() => void act.sort(n.id, 'matters', lastList())}>
              T
            </button>
            <button type="button" className={css.key} aria-label={`${n.text}: someday`} onClick={() => void act.sort(n.id, 'someday', lastList())}>
              S
            </button>
          </li>
        ))}
      </ul>
      {notes.length > NOTES && <TextLink to="/tasks">All {notes.length}</TextLink>}
    </section>
  );
}

function SideColumn({ world }: { world: World }) {
  const us = useUs();
  const s = useShelf();
  const h = headline(us);
  return (
    <div>
      <Link to="/us" className={cx(ui.big, css.date)} aria-label={`Us: ${h.title}, ${h.sub}`}>
        <WorldScene world={world} activity="date" at={0.7} h={195} quiet />
        <span className={css.dateFade} />
        <span className={css.dateWords}>
          <Heading as="span" size="title">
            {h.title}
          </Heading>
          <span>{us.card.kind === 'next' ? shortWhen(us.card.date, us.card.inDays, h.sub) : h.sub}</span>
        </span>
        {us.together !== null && <span className={css.together}>{us.together.toLocaleString('en-IN')} days together</span>}
      </Link>
      <section className={css.block}>
        <SectionHead title="On the go" action={<TextLink to="/shelf">Open shelf</TextLink>} />
        {s.onTheGo.length ? (
          <div className={css.covers}>
            {s.onTheGo.slice(0, 3).map((x) => (
              <Link key={x.it.id} to={`/shelf?open=${x.it.id}`} aria-label={x.it.title}>
                <Cover item={x.it} w={80} />
                <span className={css.coverBar}>
                  <Bar value={itemProgress(x) ?? 0} />
                </span>
                <span className={ui.faint}>{x.kind === 'book' ? `Page ${x.it.current_page}` : gameHours(x.it) ? `${hrs(x.it.hours_logged)} of ${hrs(gameHours(x.it))} hrs` : `${hrs(x.it.hours_logged)} hrs`}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className={ui.muted}>Nothing on the go. The shelf has ideas.</p>
        )}
      </section>
    </div>
  );
}
