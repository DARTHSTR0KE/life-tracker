import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Bar, Btn, cx, Heading, Plus, TextLink } from '../components/kit';
import ui from '../components/ui.module.css';
import type { Task } from '../data/db';
import { RULES } from '../rules/config';
import type { RouteStop } from '../rules/route';
import { nowMark, rail, RAIL_X, type RailStop, type StopState } from '../scenes/dials';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { briefDay, type Day } from './useDay';
import { addDays } from '../rules/day';
import { useTaskActions } from './useTaskActions';
import { FromBefore } from './FromBefore';
import { tapSecret } from './WorldScene';
import { useWhenAsk } from './WhenSheet';
import css from './today.module.css';

/** The day in order, with the road, the building or the map line drawn beside it. */
export function DayRoute({ d, top, onOpenTask, onOpenStop, onAdd, after, card }: { d: Day; top: ReactNode; onOpenTask: (id: string) => void; onOpenStop: (s: RouteStop<Task>) => void; onAdd: () => void; after?: ReactNode; card?: ReactNode }) {
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  const [showDone, setShowDone] = useState(false);
  const [scan, setScan] = useState(false);
  const { route } = d;
  // With nothing else for now, the plan is what is now.
  const planIsNow = !!card && (!route.now || d.card?.phase === 'now');
  const box = useRef<HTMLDivElement>(null);
  const { stops, h } = useStops(box);
  const nowY = stops.find((s) => s.state === 'now')?.y;
  const f = d.nowSteps.length ? d.nowSteps.filter((s) => s.done).length / d.nowSteps.length : 0;
  const mark = nowMark(theme, f || 0.02);
  const hold = useHold(() => {
    if (theme === 'vice') void tapSecret('secret_station');
    if (theme === 'firstlight') {
      void tapSecret('scan_mode');
      setScan(true);
      setTimeout(() => setScan(false), 5000);
    }
  });

  return (
    <div ref={box} className={cx(css.route, scan && css.scan)}>
      <svg className={css.rail} aria-hidden dangerouslySetInnerHTML={{ __html: h ? rail(theme, stops, h) : '' }} />
      {nowY !== undefined && (
        <svg className={css.mark} {...hold} style={{ left: RAIL_X + mark.box[0], top: nowY + mark.box[1] }} width={mark.box[2]} height={mark.box[3]} viewBox={mark.box.join(' ')} aria-hidden dangerouslySetInnerHTML={{ __html: mark.svg }} />
      )}
      <div className={css.col}>
        {!card && top}
        {card && (
          <div data-stop={planIsNow ? 'now' : 'next'} className={cx(css.nowWrap, css.planWrap)}>
            {card}
          </div>
        )}
        {card && top}
        {route.done.length > 0 && (
          <>
            <button type="button" className={cx(css.stop, css.past)} data-stop={planIsNow ? undefined : 'done'} aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>
              <span className={ui.grow}>{route.done.length} done {!d.night && d.dayMin < 720 ? 'this morning' : 'today'}</span>
              <span className={showDone ? css.open : undefined}>
                <Icon name="chev" size={18} />
              </span>
            </button>
            {showDone && (
              <ul className={css.doneList}>
                {route.done.map((t) => (
                  <li key={t.id}>
                    <button type="button" className={css.doneRow} onClick={() => onOpenTask(t.id)}>
                      <span className={ui.cut}>{t.title}</span>
                      <Plus n={RULES.tasks.byQuadrant[t.quadrant].pts} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {(route.now || !card) && (
          <div data-stop={planIsNow ? 'next' : 'now'} className={css.nowWrap}>
            {route.now ? <NowCard d={d} task={route.now} onOpen={() => onOpenTask(route.now!.id)} /> : <EmptyNow d={d} onAdd={onAdd} />}
          </div>
        )}

        {route.later.map((s) => (
          <StopRow key={s.id} s={s} onOpen={() => (s.task ? onOpenTask(s.task.id) : onOpenStop(s))} />
        ))}
        {route.whenever.length > 0 && <p className={css.whenever}>Whenever</p>}
        {route.whenever.map((s) => (
          <StopRow key={s.id} s={s} onOpen={() => (s.task ? onOpenTask(s.task.id) : onOpenStop(s))} />
        ))}
        {d.afterMidnight.length > 0 && (
          <p className={css.whenever}>
            After midnight <span className={css.lateDay}>{briefDay(addDays(d.day, 1))}</span>
          </p>
        )}
        {d.afterMidnight.map((s) => (
          <StopRow key={s.id} s={s} onOpen={() => (s.task ? onOpenTask(s.task.id) : onOpenStop(s))} />
        ))}
        {after}
        {d.waits.length > 0 && <p className={css.whenever}>The rest can wait</p>}
        {d.waits.map((t) => (
          <StopRow key={t.id} s={{ id: t.id, kind: 'task', title: t.title, time: null, task: t }} onOpen={() => onOpenTask(t.id)} />
        ))}
        <FromBefore tasks={d.before} steps={d.steps} today={d.day} onOpen={onOpenTask} />
        <span className="sr-only">{v.nav.today}</span>
      </div>
    </div>
  );
}

function StopRow({ s, onOpen }: { s: RouteStop<Task>; onOpen: () => void }) {
  const change = useWhenAsk((a) => a.change);
  const timed = !!s.task && !!s.time;
  const row = (
    <button type="button" className={css.stop} data-stop="next" onClick={onOpen}>
      <span className={cx(ui.grow, css.stopWords)}>
        <span className={ui.cut}>{s.title}</span>
        {s.note && <span className={cx(ui.faint, ui.cut)}>{s.note}</span>}
      </span>
      {s.cal && <span className={css.calMark}><Icon name="cal" size={17} /></span>}
      {timed ? null : s.time ? <span className={css.time}>{s.time}</span> : s.task?.estimate_min ? <span className={css.time}>{s.task.estimate_min} min</span> : null}
    </button>
  );
  if (!timed) return row;
  return (
    <div className={css.timed}>
      {row}
      <button type="button" className={cx(css.time, css.change)} aria-label={`${s.title}: ${s.time}, change the time`} onClick={() => change(s.task!.id)}>
        {s.time}
      </button>
    </div>
  );
}

/** "Add the captions" → "add the captions" (names and short forms keep their capital). */
const lowerFirst = (s: string) => (/^[A-Z][a-z]* [a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** The one thing to do now. */
function NowCard({ d, task, onOpen }: { d: Day; task: Task; onOpen: () => void }) {
  const act = useTaskActions();
  const n = d.nowSteps.length;
  const done = d.nowSteps.filter((s) => s.done).length;
  const paused = d.settings.focusPaused?.taskId === task.id;
  return (
    <section className={cx(ui.card, ui.main, css.now)} aria-label="Now">
      <button type="button" className={css.nowTop} onClick={onOpen} aria-label={`Open ${task.title}`}>
        <span className={ui.grow}>
          <span className={css.nowWhen}>{d.until ? `Now, until ${d.until}` : 'Now'}</span>
          <Heading as="p" size="title" className={css.nowTitle}>
            {task.title}
          </Heading>
        </span>
        <Plus n={RULES.tasks.byQuadrant[task.quadrant].pts} />
      </button>
      {n > 0 && (
        <div className={css.nowBar}>
          <Bar value={done / n} label={`${done} of ${n} steps done`} />
        </div>
      )}
      <div className={css.nowFoot}>
        <span className={ui.grow}>
          {d.step ? (
            <>
              <span className={cx(css.nextStep, ui.cut)}>Next: {lowerFirst(d.step.title)}</span>
              <span className={ui.faint}>
                Step {done + 1} of {n}
              </span>
            </>
          ) : (
            <TextLink onClick={() => void act.done(task)}>{n ? 'All steps done. Finish it' : 'Done already'}</TextLink>
          )}
        </span>
        {d.running ? (
          <Btn size="mid" icon="clock" onClick={() => act.open(task.id)}>
            Open
          </Btn>
        ) : (
          <Btn size="mid" icon="play" onClick={() => void act.start(task)}>
            {paused ? 'Go on' : 'Start'}
          </Btn>
        )}
      </div>
    </section>
  );
}

export function EmptyNow({ d, onAdd }: { d: Day; onAdd: () => void }) {
  if (d.dateDay)
    return (
      <section className={cx(ui.card, ui.main, css.now)} aria-label="Now">
        <Heading size="title">Date day</Heading>
        <p className={css.emptyLine}>Everything else can wait until tomorrow.</p>
        <div className={css.nowFoot}>
          <Link to={`/us/days/${d.dateDay.id}/plan`} className={cx(ui.link, ui.grow)} style={{ justifyContent: 'flex-start' }}>
            The plan
          </Link>
          <Btn size="mid" icon="us" to={`/live/${d.dateDay.id}?start=1`}>
            Start the day
          </Btn>
        </div>
      </section>
    );
  // A day given to a plan, or away: nothing is asked of it.
  if (d.waits.length || d.moment?.phase === 'away')
    return (
      <section className={cx(ui.card, ui.main, css.now)} aria-label="Now">
        <Heading size="title">Nothing to do now</Heading>
        <p className={css.emptyLine}>The rest can wait until you are back.</p>
      </section>
    );
  const finished = d.route.done.length > 0;
  return (
    <section className={cx(ui.card, ui.main, css.now)} aria-label="Now">
      <Heading size="title">{finished ? 'All clear' : 'Nothing planned yet'}</Heading>
      <p className={css.emptyLine}>{finished ? 'Everything for today is done. Enjoy the evening.' : 'One small thing is enough to start.'}</p>
      <Btn size="mid" icon="plus" ghost={finished} onClick={onAdd}>
        Add one thing
      </Btn>
    </section>
  );
}

/** Where each stop's middle is, for the drawing beside it. */
function useStops(ref: React.RefObject<HTMLDivElement | null>): { stops: RailStop[]; h: number } {
  const [m, setM] = useState<{ stops: RailStop[]; h: number }>({ stops: [], h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      const stops = [...el.querySelectorAll<HTMLElement>('[data-stop]')].map((s) => {
        const r = s.getBoundingClientRect();
        return { y: Math.round(r.top - top + r.height / 2), state: s.dataset.stop as StopState };
      });
      const next = { stops, h: Math.round(el.offsetHeight) };
      setM((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    [el, ...el.querySelectorAll('[data-stop]')].forEach((x) => ro.observe(x));
    return () => ro.disconnect();
  });
  return m;
}

/** Press and hold (0.6 s). */
function useHold(run: () => void) {
  const id = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = () => clearTimeout(id.current);
  return {
    onPointerDown: () => {
      stop();
      id.current = setTimeout(run, 600);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}
