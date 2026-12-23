import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Heading, IconBtn } from '../components/kit';
import ui from '../components/ui.module.css';
import { updateSettings } from '../data/base';
import { db } from '../data/db';
import { useAllSteps, useHabitDay, useStreakInfo } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { addDays, dayKey, minuteOfDay } from '../rules/day';
import { habitsDoneCount } from '../rules/habits';
import { lateUntil } from '../rules/myDay';
import { hmToMin, todayTasks } from '../rules/route';
import { fill } from '../theme/vocabulary';
import { useDay } from './useDay';
import { useTaskActions } from './useTaskActions';
import { useWorld } from './useWorld';
import { WorldScene } from './WorldScene';
import { asHeading, dayWords } from './goodnightWords';
import css from './goodnight.module.css';

/** Closing the day: what got done, and a kind place for what did not fit. Changes no points. */
export function GoodnightScreen() {
  const navigate = useNavigate();
  const d = useDay();
  const world = useWorld();
  const act = useTaskActions();
  // At 01:00 it is still last evening that he closes.
  const eve = d.evening;
  const row = useHabitDay(eve);
  const { streak } = useStreakInfo(d.day);
  const allSteps = useAllSteps();
  const pts = useLiveQuery(async () => (await db.ledger.where('day').equals(eve).toArray()).reduce((n, r) => n + r.pts_delta, 0), [eve], 0);
  // The ones you already looked at tonight and left as they are.
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const open = (d.night ? todayTasks(d.tasks, eve) : [d.route.now, ...d.route.later.map((s) => s.task), ...d.route.whenever.map((s) => s.task)]).filter((t) => t !== null && !kept.has(t.id));
  const rule = ruleOf(d.settings);
  const done = d.night ? d.tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, rule) >= eve) : d.route.done;
  const one = open[0] ?? null;
  const habits = d.dateDay || !row ? 0 : habitsDoneCount(row, d.settings.targets);
  // After waking up: what comes before he sleeps is still tonight.
  const next = addDays(eve, 1);
  const late = lateUntil(d.settings.myDay);
  const first = d.tasks.filter((t) => t.status === 'open' && t.plan_day === next && t.plan_time && hmToMin(t.plan_time) >= late).sort((a, b) => minuteOfDay(a.plan_time!, d.from) - minuteOfDay(b.plan_time!, d.from))[0];

  const goodnight = async () => {
    await updateSettings({ goodnightDay: eve });
    navigate('/', { replace: true });
  };
  return (
    <div className={css.page}>
      <header className={css.scene}>
        <WorldScene world={world} activity="sleep" left={10} />
        <div className={css.fade} />
        <IconBtn icon="close" label="Not yet" onClick={() => navigate(-1)} className={css.close} />
      </header>
      <div className={css.body}>
        <Heading as="h1" className={css.title}>
          {asHeading(done.length, habits)}
        </Heading>
        <p className={css.summary}>{dayWords(done.length, row?.steps ?? 0, row?.pages_read ?? 0)}</p>
        <div className={css.stats}>
          <span>
            <Heading as="span" size="screen" className={css.pts}>
              {pts >= 0 ? '+' : ''}
              {pts.toLocaleString('en-IN')}
            </Heading>
            <span className={ui.faint}>{d.night ? 'points yesterday' : 'points today'}</span>
          </span>
          <span>
            <Heading as="span" size="screen">
              {streak}
            </Heading>
            <span className={ui.faint}>day streak</span>
          </span>
        </div>
        {one && (
          <section className={`${ui.card} ${ui.main}`} aria-label="Something for another day">
            <p className={ui.faint}>{open.length === 1 ? 'One thing did not fit' : `${open.length} things did not fit. One by one`}</p>
            <p className={css.one}>{one.title}</p>
            {allSteps.some((s) => s.task_id === one.id && s.done) && <p className={ui.faint}>Already started, and that counts.</p>}
            <div className={css.two}>
              <Btn ghost size="mid" onClick={() => void act.place(one.id, d.night ? 'today' : 'tomorrow')}>
                {d.night ? 'Today' : 'Tomorrow'}
              </Btn>
              <Btn ghost size="mid" onClick={() => void act.place(one.id, 'someday')}>
                Someday
              </Btn>
            </div>
            <button type="button" className={css.leave} onClick={() => setKept(new Set([...kept, one.id]))}>
              Leave it where it is
            </button>
          </section>
        )}
      </div>
      <footer className={css.foot}>
        <Btn block size="lg" icon="moon" onClick={() => void goodnight()}>
          Goodnight
        </Btn>
        <p className={ui.muted}>{first ? fill(d.night ? 'The day starts with {t} at {time}' : 'Tomorrow starts with {t} at {time}', { t: first.title, time: first.plan_time! }) : 'Tomorrow is a fresh page'}</p>
      </footer>
    </div>
  );
}
