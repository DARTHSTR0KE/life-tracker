// [55] Special days: the next round day, birthdays, the years. A day out and a movie night are under
// Coming up.
import { useId, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Chips, GoRow, Row, Switch } from '../../components/rows';
import ui from '../../components/ui.module.css';
import type { SpecialDay } from '../../data/db';
import { useHidden } from '../../data/onlyMine';
import { useSettings, useSpecialDay, useSpecialDaysLoading, useTodayKey } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { addSpecialDay, deleteSpecialDay, restoreSpecialDay, updateSpecialDay } from '../../data/specialDaysRepo';
import { DEFAULT_REMINDERS, type ReminderSpec, type SpecialKind } from '../../rules/notify';
import { nextRoundDay } from '../../rules/outing';
import { partnerName } from '../../rules/partner';
import { fillPartner, officialDay, onceEach, upcoming, type SpecialGroup } from '../../rules/specialDays';
import { count } from '../../rules/words';
import { useFeedback } from '../feedback';
import { isOuting } from '../plans/outings';
import { useBack } from '../plans/PlanPage';
import { Reminders } from '../plans/Reminders';
import { Field } from '../WhenPicker';
import { fullDay } from '../useDay';
import { useUs, type Us } from './useUs';
import css from '../plans/plan.module.css';

export interface DayRow {
  key: string;
  title: string;
  date: string;
  small: string;
  end: string;
  inDays: number;
  to?: string;
}
const FIRST = 3;
const ahead = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 0 ? `${(-n).toLocaleString('en-IN')} days ago` : `in ${n} days`);

/** What is next, by date, and at the end the day it began. */
export function dayRows({ days, since, today, partner, together }: Pick<Us, 'days' | 'since' | 'today' | 'partner' | 'together'>, only?: 'friends' | 'two'): DayRow[] {
  const theirs = (d: SpecialDay) => d.group === 'partner' || d.group === 'anniversary';
  const off = officialDay(days);
  const rows = onceEach(upcoming(days.filter((d) => !isOuting(d) && (!only || (only === 'two') === theirs(d))), today, partner)).map(({ day, date, inDays, title }): DayRow => {
    const hers = day.kind === 'birthday' && day.group === 'partner';
    return {
      key: day.id,
      title,
      date,
      small: hers && inDays > 21 ? 'I ask for ideas three weeks before' : fullDay(date),
      end: ahead(inDays),
      inDays,
      to: `/us/days/${day.id}`,
    };
  });
  if (only !== 'friends' && since && together !== null) {
    const round = nextRoundDay(since, today);
    rows.push({ key: 'round', title: `Day ${round.n.toLocaleString('en-IN')}`, date: round.date, small: fullDay(round.date), end: ahead(round.inDays), inDays: round.inDays });
  }
  rows.sort((a, b) => a.inDays - b.inDays || a.title.localeCompare(b.title));
  if (only !== 'friends' && since && together) rows.push({ key: 'first', title: 'Day 1', date: since, small: `${fullDay(since)} ${since.slice(0, 4)}`, end: ahead(-together), inDays: -together, to: off ? `/us/days/${off.id}` : undefined });
  return rows;
}

export const DaysPage = () => <Days only="friends" />;
/** Everything about the two of them, in one place: hidden as one row while "Only my own things" is on. */
export const TwoPage = () => <Days only="two" />;

function Days({ only }: { only: 'friends' | 'two' }) {
  const hidden = useHidden();
  const us = useUs();
  const back = useBack('/us');
  const [all, setAll] = useState(false);
  const [params] = useSearchParams();
  const linked = params.get('open');
  const day = us.days.find((d) => d.id === linked);
  // "Free on Sunday?" on the widget, and links of older versions to one day.
  if (params.get('add') === 'date') return <Navigate to={`/us/plans/new?what=day_out${us.free ? `&day=${us.free}` : ''}`} replace />;
  if (day) return <Navigate to={isOuting(day) ? `/us/plan/${day.id}` : `/us/days/${day.id}`} replace />;
  const rows = dayRows(us, only);
  const two = only === 'two';
  if (two && hidden) return <Navigate to="/us" replace />;
  const next = rows.filter((r) => r.inDays >= 0);
  const was = rows.filter((r) => r.inDays < 0);
  const shown = all ? next : next.slice(0, FIRST);
  return (
    <CardPage picture={two ? 'date' : 'friends'} back={back} say={two ? (us.together !== null ? `Day ${us.together.toLocaleString('en-IN')} together` : 'The two of you') : 'Birthdays'}>
      <div className={css.facts}>
        {[...shown, ...was].map((r, i) =>
          r.to ? (
            <GoRow key={r.key} line plain title={r.title} small={r.small} note={i === 0 ? <span className={css.soon}>{r.end}</span> : r.end} to={r.to} />
          ) : (
            <Row key={r.key} title={r.title} small={r.small} className={css.big}>
              <span className={cx(css.end, i === 0 && css.soon)}>{r.end}</span>
            </Row>
          ),
        )}
      </div>
      {rows.length === 0 && <p className={css.none}>{two ? 'The day it began, her birthday, the years. I count them, and tell you in time.' : 'Birthdays, and anything you want to be told about in time.'}</p>}
      <Btn block size="lg" className={css.save} to="/us/days/new">
        {two ? 'Add a day' : 'Add a birthday'}
      </Btn>
      {two && (
        <div className={css.links}>
          <TextLink to="/us/notes">Things about Ar</TextLink>
        </div>
      )}
      {next.length > shown.length && (
        <div className={css.links}>
          <TextLink onClick={() => setAll(true)}>{count(next.length - shown.length, 'more', 'more')}</TextLink>
        </div>
      )}
    </CardPage>
  );
}

type Kind = Exclude<SpecialKind, 'date_day' | 'movie_night'>;
const KINDS: { value: Kind; label: string }[] = [
  { value: 'birthday', label: 'A birthday' },
  { value: 'anniversary', label: 'Every year again' },
  { value: 'other', label: 'Something else' },
];
const PLACEHOLDER: Record<Kind, string> = { birthday: 'Asha’s birthday', anniversary: 'The day we moved', other: 'Name of the day' };

export function DayPage() {
  const { id } = useParams();
  const day = useSpecialDay(id === 'new' ? undefined : id);
  const loaded = useSpecialDaysLoading();
  if (id === 'new') return <DayForm key="new" />;
  if (!loaded || day === undefined) return null;
  if (!day) return <Navigate to="/us/days" replace />;
  if (isOuting(day)) return <Navigate to={`/us/plan/${day.id}`} replace />;
  return <DayForm key={day.id} day={day} />;
}

const pad = (n: number) => String(n).padStart(2, '0');
const dateOf = (d: SpecialDay | undefined, today: string) => (!d ? null : (d.date ?? `${d.since_year ?? today.slice(0, 4)}-${pad(d.month ?? 1)}-${pad(d.day ?? 1)}`));
const same = (a: readonly ReminderSpec[], b: readonly ReminderSpec[]) => JSON.stringify(a) === JSON.stringify(b);

function DayForm({ day }: { day?: SpecialDay }) {
  const today = useTodayKey();
  const partner = partnerName(useSettings().partnerName);
  const navigate = useNavigate();
  const back = useBack('/us/days');
  const report = useFeedback((s) => s.report);
  const hidden = useHidden();
  const [kind, setKind] = useState<Kind>((day?.kind as Kind | undefined) ?? 'birthday');
  const [title, setTitle] = useState(day?.title.replace(/^Anniversary:\s*/i, '') ?? '');
  const [date, setDate] = useState(dateOf(day, today));
  const [yearly, setYearly] = useState(day?.repeat_yearly ?? true);
  const [group, setGroup] = useState<SpecialGroup>(day?.group && day.group !== 'anniversary' ? day.group : 'friend');
  const [since, setSince] = useState(day?.since_year ? String(day.since_year) : '');
  const [reminders, setReminders] = useState<ReminderSpec[] | null>(day?.reminders ?? null);
  const [more, setMore] = useState(!!day);
  const id = useId();
  const usual = DEFAULT_REMINDERS[kind];
  const name = title.trim() || (kind === 'birthday' && group === 'partner' ? '{partner}’s birthday' : '');
  const valid = !!name && !!date;
  const save = async () => {
    if (!valid) return;
    // Its old way of writing keeps "2 years since we …".
    const was = /^Anniversary:\s*/i.exec(day?.title ?? '')?.[0] ?? '';
    const fields = {
      kind,
      title: kind === 'anniversary' ? was + name : name,
      date: date!,
      repeat_yearly: yearly,
      group: kind === 'birthday' ? group : kind === 'anniversary' ? ('anniversary' as const) : null,
      since_year: kind === 'anniversary' ? (/^\d{4}$/.test(since) ? Number(since) : date! < today ? Number(date!.slice(0, 4)) : null) : null,
      // The usual ones stay null, so later changes to them reach this day too.
      reminders: !reminders || same(reminders, usual) ? null : reminders,
    };
    if (day) await updateSpecialDay(day.id, fields);
    else await addSpecialDay(fields);
    back();
  };
  return (
    <CardPage picture="date" back={back} say={day ? fillPartner(title, partner) || 'A special day' : 'Which day?'}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className={css.chips}>
          <Chips
            label="What is it?"
            value={kind}
            options={hidden ? KINDS.filter((k) => k.value !== 'anniversary' || kind === 'anniversary') : KINDS}
            onChange={(k) => {
              setKind(k);
              setYearly(k !== 'other');
            }}
          />
        </div>
        {kind === 'birthday' && (
          <>
            <Ask>Whose?</Ask>
            <div className={css.chips}>
              <Chips
                label="Whose?"
                value={group}
                options={[
                  ...(hidden ? [] : [{ value: 'partner' as const, label: partner }]),
                  { value: 'family', label: 'Family' },
                  { value: 'friend', label: 'A friend' },
                ]}
                onChange={setGroup}
              />
            </div>
          </>
        )}
        <Ask htmlFor={`${id}n`}>Its name</Ask>
        <input id={`${id}n`} className={cx(ui.input, css.field)} value={fillPartner(title, partner)} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'birthday' && group === 'partner' ? `${partner}’s birthday` : PLACEHOLDER[kind]} maxLength={80} autoComplete="off" />
        <Ask>When?</Ask>
        <div className={cx(ui.chips, css.chips)}>
          <Field type="date" label="Pick a day" value={date} show={date ? `${fullDay(date)}${date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${date.slice(0, 4)}`}` : null} onPick={setDate} />
        </div>
        {more && (
          <div className={css.more}>
            <Row title="Every year">
              <Switch on={yearly} label="Every year" onChange={setYearly} />
            </Row>
            {kind === 'anniversary' && (
              <>
                <Ask htmlFor={`${id}y`}>Since which year?</Ask>
                <input id={`${id}y`} className={cx(ui.input, css.field)} inputMode="numeric" maxLength={4} value={since} onChange={(e) => setSince(e.target.value.replace(/\D/g, ''))} placeholder="Then I count the years" />
              </>
            )}
            <Ask>Reminders</Ask>
            <Reminders value={reminders ?? usual} onChange={setReminders} />
            {(reminders ?? usual).some((r) => r.time >= '22:30' || r.time < '07:30') && <p className={css.quietLine}>While you sleep nothing rings, except a birthday’s 11:30 pm the evening before, so you can wish at midnight.</p>}
          </div>
        )}
        <Btn type="submit" block size="lg" className={css.save} disabled={!valid}>
          Save
        </Btn>
        <div className={css.links}>
          {!more && <TextLink onClick={() => setMore(true)}>More</TextLink>}
          {day && (
            <TextLink
              quiet
              onClick={async () => {
                await deleteSpecialDay(day.id);
                report(NOTHING, { undo: () => restoreSpecialDay(day.id) });
                navigate('/us/days', { replace: true });
              }}
            >
              Delete this day
            </TextLink>
          )}
        </div>
      </form>
    </CardPage>
  );
}
