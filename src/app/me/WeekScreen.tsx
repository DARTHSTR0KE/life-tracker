import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { cx, IconBtn } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { End, GoRow, Row } from '../../components/rows';
import { Segmented } from '../../components/Segmented';
import { chapterCount } from '../../content/year';
import { db } from '../../data/db';
import { useAllTaskTitles, useFocusSessions, useNow, usePlans, useSettings, useSpecialDays, useTodayKey } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { addDays } from '../../rules/day';
import { formatDuration } from '../../rules/panel';
import { useHidden } from '../../data/onlyMine';
import { partnerName } from '../../rules/partner';
import { ACCURACY_TASKS, estimateAccuracy, minutesByTask, timeReport, type TimeRange } from '../../rules/time';
import { lastSevenDays, slipCounts, weekHours, weekWords, type WeekDay } from '../../rules/week';
import { count } from '../../rules/words';
import { useMe, type DayMark } from './useMe';
import css from './me.module.css';

const DAY_FMT = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const LONG = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const LETTER = new Intl.DateTimeFormat('en-IN', { weekday: 'narrow', timeZone: 'UTC' });
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

const kindsOf = (hidden: boolean) => [
  { id: 'work', label: 'Work' },
  { id: 'play', label: 'Games and books' },
  { id: 'together', label: hidden ? 'Out' : 'Together' },
] as const;

/** Where the last seven days went, what got in the way, the four habits, and time per task. */
export function WeekScreen() {
  const today = useTodayKey();
  const settings = useSettings();
  const now = useNow(30_000);
  const sessions = useFocusSessions();
  const plans = usePlans();
  const special = useSpecialDays();
  const days = lastSevenDays(today);
  const got = useLiveQuery(
    async () => ({
      games: (await db.game_sessions.toArray()).filter((g) => !g.deleted_at),
      logs: (await db.reading_logs.where('day').between(days[0], today, true, true).toArray()).filter((l) => !l.deleted_at),
      comics: (await db.series_logs.where('day').between(days[0], today, true, true).toArray()).filter((l) => !l.deleted_at),
      slips: (await db.slips.where('day').between(days[0], today, true, true).toArray()).filter((s) => !s.deleted_at),
    }),
    [days[0], today],
  );
  const week = weekHours({ today, now: now.getTime(), rule: ruleOf(settings), partner: partnerName(settings.partnerName), sessions, games: got?.games ?? [], logs: got?.logs ?? [], comics: got?.comics ?? [], plans, special });
  const chapters = (got?.comics ?? []).reduce((n, c) => n + c.chapters, 0);
  const hidden = useHidden();
  const slips = slipCounts(got?.slips ?? [], days);
  return (
    <ListPage title="Your week" sub={weekWords(week, hidden ? 'out' : undefined)} back="/me" picture="home">
      <Card label="Where the days went">
        <Bars week={week} />
        {chapters > 0 && <p className={css.chapters}>{chapterCount(chapters)} of manga and comics</p>}
      </Card>
      {slips.length > 0 && (
        <Card title="What got in the way">
          <ul className={css.way}>
            {slips.map((s) => (
              <li key={s.code}>
                <span>{s.words}</span>
                <i aria-hidden>
                  <b style={{ width: `${(s.n / Math.max(5, slips[0].n)) * 100}%` }} />
                </i>
                <span>{s.n}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <GoodDays />
      <TimeSpent />
      <Card title="More">
        <GoRow icon="stack" title="Why things slip" small="The last 12 weeks" to="/me/why" />
      </Card>
    </ListPage>
  );
}

/** Seven bars of three colours. */
const BARS = 98;
function Bars({ week }: { week: readonly WeekDay[] }) {
  const KINDS = kindsOf(useHidden());
  const most = Math.max(8 * 60, ...week.map((d) => d.work + d.play + d.together));
  return (
    <>
      <ul className={css.week}>
        {week.map((d) => (
          <li key={d.day} aria-label={`${LONG.format(asDate(d.day))}: ${KINDS.filter((k) => d[k.id]).map((k) => `${k.label.toLowerCase()} ${formatDuration(d[k.id])}`).join(', ') || 'nothing with a clock'}`}>
            {[...KINDS].reverse().map((k) => d[k.id] > 0 && <i key={k.id} className={css[k.id]} style={{ height: Math.max(5, (d[k.id] / most) * BARS) }} />)}
            <span aria-hidden>{LETTER.format(asDate(d.day))}</span>
          </li>
        ))}
      </ul>
      <p className={css.legend} aria-hidden>
        {KINDS.map((k) => (
          <span key={k.id}>
            <i className={css[k.id]} />
            {k.label}
          </span>
        ))}
      </p>
    </>
  );
}

const MARK_WORDS: Record<DayMark, string> = { done: 'done', freeze: 'covered', none: 'a day off', today: 'today' };
/** The four habits of these days. A day off is just a plain mark. */
function GoodDays() {
  const { week, streak, back, freezes, freezeSlots } = useMe();
  return (
    <Card title="Every day" note={streak ? `${streak} in a row` : undefined}>
      <ul className={css.marks}>
        {week.map((d) => (
          <li key={d.day} aria-label={`${LONG.format(asDate(d.day))}: ${MARK_WORDS[d.mark]}`}>
            <span className={cx(css.mark, css[d.mark])}>{(d.mark === 'done' || d.mark === 'freeze') && <Icon name={d.mark === 'done' ? 'tick' : 'star'} size={18} />}</span>
            {LETTER.format(asDate(d.day))}
          </li>
        ))}
      </ul>
      {back && <p className={css.chapters}>Do three of four today and your {count(back.days, 'day is', 'days are')} back.</p>}
      <p className={css.chapters}>{freezeWords(freezes, freezeSlots)}</p>
    </Card>
  );
}
/** "One day covered": earned, never bought (rules/streak.ts). */
const freezeWords = (held: number, slots: number): string =>
  `${held ? `${count(held, 'day', 'days', true)} can be missed.` : 'No day covered yet.'} Five good days in a week cover one more, up to ${slots}.`;

/** Time per task, a day or a week at a time, and how his guesses compare. */
function TimeSpent() {
  const today = useTodayKey();
  const settings = useSettings();
  const now = useNow(30_000);
  const sessions = useFocusSessions();
  const titles = useAllTaskTitles();
  const [range, setRange] = useState<TimeRange>('day');
  const [offset, setOffset] = useState(0);
  const day = addDays(today, offset * (range === 'day' ? 1 : 7));
  const r = timeReport({ sessions, now, range, day, rolloverMin: ruleOf(settings) });
  const done = useLiveQuery(() => db.tasks.where('status').equals('done').toArray(), [], []);
  const accuracy = estimateAccuracy(done, minutesByTask(sessions, now));
  const heading = range === 'day' ? (offset === 0 ? 'Today' : offset === -1 ? 'Yesterday' : DAY_FMT.format(asDate(day))) : offset === 0 ? 'This week' : `Week of ${DAY_FMT.format(asDate(r.days[0]))}`;
  return (
    <Card title="Time with a clock">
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
      <div className={css.nav}>
        <IconBtn icon="left" label={range === 'day' ? 'The day before' : 'The week before'} onClick={() => setOffset((o) => o - 1)} />
        <p>
          <span>{heading}</span>
          <b>{r.total ? formatDuration(r.total) : range === 'day' ? 'You didn’t use the clock that day.' : 'You didn’t use the clock that week.'}</b>
        </p>
        {offset < 0 ? <IconBtn icon="chev" label={range === 'day' ? 'The next day' : 'The next week'} onClick={() => setOffset((o) => o + 1)} /> : <span className={css.gap} />}
      </div>
      {r.rows.map((row) => (
        <Row key={row.taskId ?? 'none'} title={row.taskId ? (titles.get(row.taskId) ?? 'A task') : 'Without a task'} small={row.sessions > 1 ? `${row.sessions} times` : undefined}>
          <End>{formatDuration(row.minutes)}</End>
        </Row>
      ))}
      <Row
        title={accuracy ? accuracy.line : 'Your guesses and the clock'}
        small={
          accuracy
            ? `The last ${accuracy.tasks} with a guess: ${formatDuration(accuracy.estimated)} planned, ${formatDuration(accuracy.actual)} taken. ${accuracy.aboutRight} came close.`
            : `Say how long a task takes and use the clock. The last ${ACCURACY_TASKS} show up here.`
        }
      />
    </Card>
  );
}
