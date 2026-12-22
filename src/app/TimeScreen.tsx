import { useState } from 'react';
import { Icon } from '../components/Icon';
import { ScreenHeader } from '../components/ScreenHeader';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { useAllTaskTitles, useFocusSessions, useNow, useSettings, useTodayKey } from '../data/hooks';
import { addDays } from '../rules/day';
import { formatDuration } from '../rules/panel';
import { estimateAccuracy, minutesByTask, timeReport, ACCURACY_TASKS, type TimeRange } from '../rules/time';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import s from './time.module.css';
import { ruleOf } from '../data/settings';

const DAY_FMT = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-IN', { weekday: 'narrow', timeZone: 'UTC' });
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** Time per task, per day or week, from focus sessions (Phase 4b). Reached from Settings. */
export function TimeScreen() {
  const v = useVocab();
  const today = useTodayKey();
  const settings = useSettings();
  const now = useNow(30_000);
  const sessions = useFocusSessions();
  const titles = useAllTaskTitles();
  const [range, setRange] = useState<TimeRange>('day');
  const [offset, setOffset] = useState(0);
  const day = addDays(today, offset * (range === 'day' ? 1 : 7));
  const r = timeReport({ sessions, now, range, day, rolloverMin: ruleOf(settings) });
  const max = Math.max(1, ...r.perDay);
  const done = useLiveQuery(() => db.tasks.where('status').equals('done').toArray(), [], []);
  const accuracy = estimateAccuracy(done, minutesByTask(sessions, now));
  const heading =
    range === 'day'
      ? offset === 0
        ? 'Today'
        : offset === -1
          ? 'Yesterday'
          : DAY_FMT.format(asDate(day))
      : offset === 0
        ? 'This week'
        : `Week of ${DAY_FMT.format(asDate(r.days[0]))}`;

  return (
    <>
      <ScreenHeader title={v.time.title} backTo="/me" />
      <div className={s.page}>
      <Segmented<TimeRange>
        label="Day or week"
        value={range}
        onChange={(x) => {
          setRange(x);
          setOffset(0);
        }}
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
        ]}
      />
      <div className={s.nav}>
        <button type="button" className={ui.btn} aria-label={range === 'day' ? 'Previous day' : 'Previous week'} onClick={() => setOffset((o) => o - 1)}>
          <Icon name="back" size={18} />
        </button>
        <div className={s.heading}>
          <span>{heading}</span>
          <strong className={ui.num}>{fill(v.time.total, { t: formatDuration(r.total) })}</strong>
        </div>
        <button type="button" className={ui.btn} aria-label={range === 'day' ? 'Next day' : 'Next week'} disabled={offset >= 0} onClick={() => setOffset((o) => Math.min(0, o + 1))}>
          <Icon name="chev" size={18} />
        </button>
      </div>

      {range === 'week' && (
        <ul className={s.bars} aria-label="Time per day">
          {r.days.map((d, i) => (
            <li key={d} className={s.barCol} aria-label={`${DAY_FMT.format(asDate(d))}: ${formatDuration(r.perDay[i])}`}>
              <span className={s.barTrack}>
                <span className={s.barFill} style={{ height: `${(r.perDay[i] / max) * 100}%` }} />
              </span>
              <span className={`${s.barDay} ${d === today ? s.barToday : ''}`} aria-hidden>
                {SHORT.format(asDate(d))}
              </span>
            </li>
          ))}
        </ul>
      )}

      {r.rows.length === 0 ? (
        <p className={ui.muted}>{v.time.none}</p>
      ) : (
        <ul className={s.rows}>
          {r.rows.map((row) => (
            <li key={row.taskId ?? 'none'} className={ui.listRow}>
              <span className={s.title}>{row.taskId ? (titles.get(row.taskId) ?? 'A task') : 'Focus without a task'}</span>
              <span className={s.value}>
                <span className={ui.num}>{formatDuration(row.minutes)}</span>
                <span className={ui.faint}>
                  {row.sessions} {row.sessions === 1 ? 'session' : 'sessions'}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <section className={s.accuracy} aria-labelledby="accuracy-title">
        <h2 id="accuracy-title" className={s.accTitle}>
          Estimate vs actual
        </h2>
        {accuracy ? (
          <>
            <p className={s.accLine}>{accuracy.line}</p>
            <p className={ui.faint}>
              Last {accuracy.tasks} finished {accuracy.tasks === 1 ? 'task' : 'tasks'} with an estimate: {formatDuration(accuracy.estimated)} planned,{' '}
              {formatDuration(accuracy.actual)} taken. {accuracy.aboutRight} of {accuracy.tasks} came within a quarter of the estimate.
            </p>
          </>
        ) : (
          <p className={ui.faint}>
            Give tasks an estimate and time them (or type how long they took). The last {ACCURACY_TASKS} show up here, to help you plan.
          </p>
        )}
      </section>
      </div>
    </>
  );
}
