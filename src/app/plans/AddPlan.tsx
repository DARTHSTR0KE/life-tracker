// One "Add a plan" for everything: [47] what, then [48] and [49] who goes and when. Changing a plan
// is the same second page. Nothing here changes points.
import { useId, useState } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Chips, Row, Switch } from '../../components/rows';
import ui from '../../components/ui.module.css';
import type { Plan, PlanStop } from '../../data/db';
import { NOTHING } from '../../data/outcome';
import { deleteOuting, kindFor, planFields, saveOuting, type OutingDraft, type Saved } from '../../data/outingRepo';
import { useHiddenName, useNow, usePlans, useSettings, useTodayKey } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { plainTitle } from '../../rules/onlyMine';
import { addDays, istClock } from '../../rules/day';
import { lastBagOf, sameBag } from '../../rules/bag';
import { DEFAULT_REMINDERS } from '../../rules/notify';
import { ABOUT, bareTitle, dayChoices, isSpecial, leaveFor, readOuting, timeFor, WHATS, type What } from '../../rules/outing';
import { partnerName } from '../../rules/partner';
import { USUAL_LENGTH, WAY_NAME, WAYS, type GoingBy } from '../../rules/planKinds';
import { canLast } from '../../rules/planTime';
import { minToHm } from '../../rules/route';
import { shift } from '../../rules/myDay';
import { WHO, type Who } from '../../rules/who';
import { useFeedback } from '../feedback';
import { Field } from '../WhenPicker';
import { briefDay } from '../useDay';
import { pictureFor, type Outing } from './outings';
import { weekday } from './planText';
import { Reminders } from './Reminders';
import { Stops } from './Stops';
import { TravelChips } from './TravelChips';
import { useCalendarChoice } from './useCalendarChoice';
import css from './plan.module.css';
import { time12 } from '../../rules/clock12';

export const WHAT_ICON: Record<What, IconName> = { cinema: 'film', movie_night: 'popcorn', dinner: 'food', day_out: 'today', trip: 'plane', show: 'music', wedding: 'rings', comic_con: 'mask', friends: 'friends', gym: 'gym', other: 'more' };

/** What is known before he says anything: a tile, a day, typed words, an event of the calendar. */
export interface AddPlanStart {
  what?: What | null;
  text?: string;
  day?: string | null;
  /** Made from a calendar event. */
  from?: Partial<Plan> & { what: What };
}
type Fields = Omit<OutingDraft, 'calendar' | 'title'> & { title: string };

export function AddPlan({ start = {}, old, back, onSaved, onDeleted }: { start?: AddPlanStart; old?: Outing; back: () => void; onSaved: (s: Saved, o: { what: What; day: string; title: string }) => void; onDeleted?: () => void }) {
  const today = useTodayKey();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const now = useNow(60_000);
  const clock = (() => {
    const c = istClock(now);
    return minToHm(c.hour * 60 + c.minute);
  })();
  const [text, setText] = useState(start.text ?? '');
  const hidden = useHiddenName();

  const fresh = (what: What, typed: ReturnType<typeof readOuting>): Fields => {
    const day = typed?.day ?? start.day ?? dayChoices(what, today, clock)[0];
    const title = typed ? (typed.what === what ? typed.title : bareTitle(typed.title, what)) : ABOUT[what].title;
    const who = settings.whoFor[what] ?? ABOUT[what].who;
    return {
      what,
      title: hidden !== null && title ? plainTitle(title, hidden) : title,
      // While only his own things show, "both" is not offered: then it is with others.
      who: typed?.who ?? (hidden !== null && who === 'both' ? (what === 'movie_night' ? 'me' : 'friends') : who),
      name: typed?.with_name ?? null,
      day,
      time: typed?.time ?? timeFor(what, day, today, clock),
      endDay: typed?.endDay ?? null,
      endTime: typed?.endTime ?? null,
      place: null, film: null, apart: false, travel: null, leave: null,
      goingBy: what === 'trip' ? (typed?.going_by ?? 'flight') : null,
      weekly: false, tickets: null, stops: [], bag: what === 'trip' ? [] : null, reminders: null,
    };
  };
  const first = (): Fields | null => {
    if (old) {
      const { what, title, who, name, date, time, endDate, endTime, place, film, apart, travel, leave, leaveSaid, goingBy, weekly, tickets, stops, bag, day } = old;
      // Hidden, it says "With others"; what is saved in it stays.
      return { what, title, who: old.quiet ? 'both' : who, name, day: old.plan?.start_date ?? date, time, endDay: endDate, endTime, place, film, apart, travel, leave: leaveSaid ? leave : null, goingBy, weekly, tickets, stops, bag, reminders: day?.reminders ?? null };
    }
    if (start.from) {
      const f = start.from;
      return { ...fresh(f.what, null), title: f.title ?? '', who: ABOUT[f.what].who, day: f.start_date ?? today, time: f.time ?? null, endDay: f.end_date ?? null, endTime: f.end_time ?? null, place: f.place ?? null, goingBy: f.going_by ?? (f.what === 'trip' ? 'flight' : null) };
    }
    const typed = start.text ? readOuting(start.text, now, partner, ruleOf(settings)) : null;
    if (start.what) return fresh(start.what, typed);
    return typed && typed.what !== 'other' ? fresh(typed.what, typed) : null;
  };
  const [f, setF] = useState<Fields | null>(first);

  const pick = (what: What) => setF(fresh(what, readOuting(text, now, partner, ruleOf(settings))));
  if (!f)
    return (
      <CardPage picture="mentor" blur back={back} say="What’s the plan?" className={css.tiles}>
        <form
          className={css.typed}
          onSubmit={(e) => {
            e.preventDefault();
            const typed = readOuting(text, now, partner, ruleOf(settings));
            if (typed) setF(fresh(typed.what, typed));
          }}
        >
          <input className={ui.input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Or type it: cinema Saturday 9 pm" aria-label="Type the plan" maxLength={120} autoComplete="off" enterKeyHint="next" />
          {text.trim() && (
            <Btn type="submit" block className={css.save}>
              Go on
            </Btn>
          )}
        </form>
        <div className={css.whats}>
          {WHATS.filter((w) => hidden === null || w !== 'movie_night').map((w) => (
            <button key={w} type="button" className={css.what} onClick={() => pick(w)}>
              <Icon name={WHAT_ICON[w]} size={24} />
              {ABOUT[w].name}
            </button>
          ))}
        </div>
      </CardPage>
    );
  return <How f={f} set={(p) => setF({ ...f, ...p })} old={old} start={start} today={today} clock={clock} back={old || start.what || start.from ? back : () => setF(null)} onSaved={onSaved} onDeleted={onDeleted} />;
}

const dayWord = (day: string, today: string, what: What): string =>
  day === today ? (ABOUT[what].days === 'tonight' || what === 'movie_night' ? 'Tonight' : 'Today') : day === addDays(today, 1) ? 'Tomorrow' : briefDay(day).replace(/ \w+$/, '');

function How({ f, set, old, start, today, clock, back, onSaved, onDeleted }: { f: Fields; set: (p: Partial<Fields>) => void; old?: Outing; start: AddPlanStart; today: string; clock: string; back: () => void; onSaved: (s: Saved, o: { what: What; day: string; title: string }) => void; onDeleted?: () => void }) {
  const report = useFeedback((s) => s.report);
  const partner = partnerName(useSettings().partnerName);
  // A trip has more to say from the start.
  const [more, setMore] = useState(!!old || f.what === 'trip');
  const [addingStop, setAddingStop] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const special = isSpecial(f.what, f.who);
  const cal = useCalendarChoice(old?.plan ?? undefined, !!start.from?.calendar_event);
  const trip = f.what === 'trip';
  const [a, b] = dayChoices(f.what, today, clock);
  const other = f.day !== a && f.day !== b ? f.day : null;
  const pickDay = (day: string) => set({ day, time: !old && f.time === timeFor(f.what, f.day, today, clock) ? timeFor(f.what, day, today, clock) : f.time, endDay: f.endDay && f.endDay <= day ? null : f.endDay });
  const hidden = useHiddenName() !== null;
  const say = f.title || (hidden && f.what === 'movie_night' ? 'Film' : ABOUT[f.what].name);
  const others: Who = old?.quiet ? 'both' : 'friends';
  const whos = hidden ? [{ value: 'me' as Who, label: 'Just me' }, { value: others, label: 'With others' }] : WHO.map((w) => ({ value: w.id, label: w.label }));
  const needsName = f.what === 'other';
  const lasts = !special && !f.weekly && canLast(kindFor(f.what));
  const packs = !special && ['trip', 'gym', 'wedding', 'comic_con', 'other'].includes(f.what);
  const lastBag = lastBagOf(usePlans(), kindFor(f.what), old?.id);
  const ticketed = !special && ['cinema', 'show', 'trip', 'comic_con'].includes(f.what);
  const usual = f.time && USUAL_LENGTH[kindFor(f.what)] ? shift(f.time, USUAL_LENGTH[kindFor(f.what)]!) : null;
  const begins = f.time ?? f.stops.find((s) => s.time)?.time ?? null;
  const valid = !!f.title.trim() && !!f.day;

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    const draft: OutingDraft = { ...f, title: f.title.toLowerCase().includes(partner.toLowerCase()) ? bareTitle(f.title, f.what) || f.title.trim() : f.title.trim(), endDay: lasts ? f.endDay : null, weekly: f.what === 'gym' && f.weekly, bag: packs ? f.bag : null, goingBy: trip ? f.goingBy : null, tickets: ticketed ? f.tickets : null, calendar: special ? null : cal.value };
    // What he wrote himself stays as it is, also with a name in it.
    if (old && f.title === old.title) draft.title = old.plan?.title ?? old.day?.title ?? f.title;
    const saved = await saveOuting(draft, old && { id: old.id, table: old.table }, start.from?.calendar_event ?? null);
    if (saved.table === 'plan' && !(await cal.finish({ id: saved.id, ...planFields(draft) }))) {
      setBusy(false);
      return setNote('No calendar app answered. The plan is saved here.');
    }
    onSaved(saved, { what: f.what, day: f.day, title: draft.title });
  };
  const remove = async () => {
    if (!old) return;
    const undo = await deleteOuting(old);
    report(NOTHING, { undo });
    onDeleted?.();
  };

  return (
    <CardPage picture={pictureFor(f.what, f.who, f)} back={back} say={say}>
      <form
        className={css.how}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {(needsName || start.from) && !more && (
          <input className={cx(ui.input, css.field)} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="What is it?" aria-label="What is it?" maxLength={80} autoComplete="off" autoFocus={!f.title} />
        )}
        <Ask>Who’s going?</Ask>
        <Seg label="Who’s going?" value={hidden && f.who !== 'me' ? others : f.who} options={whos} onChange={(who: Who) => set({ who })} />
        {f.what === 'movie_night' && f.who === 'both' && !hidden && (
          <>
            <Ask>Where?</Ask>
            <Seg
              label="Where?"
              value={f.apart}
              options={[
                { value: false, label: 'Same sofa' },
                { value: true, label: 'Each at home' },
              ]}
              onChange={(apart) => set({ apart })}
            />
          </>
        )}
        <Ask>When?</Ask>
        <div className={cx(ui.chips, css.chips)} role="group" aria-label="When?">
          {[a, b].map((d) => (
            <button key={d} type="button" aria-pressed={f.day === d} className={cx(ui.chip, f.day === d && ui.chipOn)} onClick={() => pickDay(d)}>
              {dayWord(d, today, f.what)}
            </button>
          ))}
          <Field type="date" label="Pick a day" value={other} show={other ? briefDay(other) : null} min={old ? undefined : today} onPick={pickDay} />
          <Field type="time" label={f.what === 'trip' ? 'When you set off' : 'Pick a time'} value={f.time} show={f.time && time12(f.time)} onPick={(time) => set({ time })} />
        </div>
        {more && (
          <div className={css.extra}>
            <Ask htmlFor={`${id}n`}>{trip ? 'Where to?' : 'Its name'}</Ask>
            <input id={`${id}n`} className={cx(ui.input, css.field)} value={trip && f.title === ABOUT.trip.title ? '' : f.title} onChange={(e) => set({ title: e.target.value || (trip ? ABOUT.trip.title : '') })} placeholder={trip ? 'Goa' : (hidden && f.what === 'movie_night' ? 'Film' : ABOUT[f.what].title) || 'What is it?'} maxLength={80} autoComplete="off" />
            {trip && (
              <>
                <Ask>Going by</Ask>
                <div className={css.chips}>
                  <Chips label="Going by" value={f.goingBy ?? undefined} options={WAYS.map((w) => ({ value: w as GoingBy, label: WAY_NAME[w] }))} onChange={(goingBy) => set({ goingBy })} />
                </div>
              </>
            )}
            {f.who === 'friends' && (
              <>
                <Ask htmlFor={`${id}w`}>Which friends?</Ask>
                <input id={`${id}w`} className={cx(ui.input, css.field)} value={f.name ?? ''} onChange={(e) => set({ name: e.target.value || null })} placeholder="Not needed" maxLength={60} autoComplete="off" />
              </>
            )}
            {special && f.what === 'movie_night' && (
              <>
                <Ask htmlFor={`${id}f`}>Which film?</Ask>
                <input id={`${id}f`} className={cx(ui.input, css.field)} value={f.film ?? ''} onChange={(e) => set({ film: e.target.value || null })} placeholder="Still deciding" maxLength={80} autoComplete="off" />
              </>
            )}
            {!special && (
              <>
                <Ask htmlFor={`${id}p`}>Where?</Ask>
                <input id={`${id}p`} className={cx(ui.input, css.field)} value={f.place ?? ''} onChange={(e) => set({ place: e.target.value || null })} placeholder="Not needed" maxLength={80} autoComplete="off" />
              </>
            )}
            {!special && (
              <>
                <Ask>{trip ? 'Back' : 'Until'}</Ask>
                <div className={cx(ui.chips, css.chips)}>
                  {lasts && <Field type="date" label="The same day" value={f.endDay} show={f.endDay ? briefDay(f.endDay) : null} min={addDays(f.day, 1)} onPick={(endDay) => set({ endDay })} />}
                  {(f.time || f.endDay) && <Field type="time" label={usual ? `About ${time12(usual)}` : 'What time?'} value={f.endTime} show={f.endTime && time12(f.endTime)} onPick={(endTime) => set({ endTime })} />}
                  {(f.endDay || f.endTime) && (
                    <button type="button" className={ui.chip} onClick={() => set({ endDay: null, endTime: null })}>
                      Clear
                    </button>
                  )}
                </div>
              </>
            )}
            <div className={css.gap} />
            {trip ? (
              <Row title="Leave the house" small="I tell you half an hour before">
                <Field type="time" label="Set a time" value={f.leave} show={f.leave && time12(f.leave)} onPick={(leave) => set({ leave, travel: null })} />
              </Row>
            ) : (
              !(f.what === 'movie_night') && (
                <div>
                  <TravelChips value={f.travel} onChange={(travel) => set({ travel, leave: null })} />
                  {(f.travel && begins) || f.leave ? <p className={css.leaveNote}>Leave the house at {time12(f.travel && begins ? leaveFor(begins, f.travel) : f.leave!)}</p> : null}
                </div>
              )
            )}
            {f.time && (
              <Row title="At a time">
                <Switch on label="At a time" onChange={() => set({ time: null, endTime: lasts && f.endDay ? f.endTime : null })} />
              </Row>
            )}
            {ticketed && (
              <Row title="Tickets booked">
                <Switch on={!!f.tickets} label="Tickets booked" onChange={(tickets) => set({ tickets })} />
              </Row>
            )}
            {packs && (
              <Row title="A list to pack" small={trip ? 'It comes up the evening before' : undefined}>
                <Switch on={!!f.bag} label="A list to pack" onChange={(on) => set({ bag: on ? (old?.bag ?? []) : null })} />
              </Row>
            )}
            {packs && !old && lastBag && !f.bag?.length && (
              <div className={css.sameBag}>
                <TextLink icon="bag" onClick={() => set({ bag: sameBag(lastBag) })}>
                  Same bag as last time
                </TextLink>
              </div>
            )}
            {packs && !!f.bag?.length && !old && <p className={css.leaveNote}>In the bag: {f.bag.map((b) => b.title).join(', ')}</p>}
            {f.what === 'gym' && (
              <Row title="Every week" small={f.weekly ? `Every ${weekday(f.day)}` : undefined}>
                <Switch on={f.weekly} label="Every week" onChange={(weekly) => set({ weekly })} />
              </Row>
            )}
            {!special && cal.view}
            {f.what !== 'movie_night' && f.what !== 'gym' && (
              <>
                <Ask>Stops</Ask>
                <Stops stops={f.stops} day={f.day} change={(stops: PlanStop[]) => set({ stops })} adding={addingStop} onAdded={() => setAddingStop(false)} link={() => setAddingStop(true)} />
              </>
            )}
            {special && (
              <>
                <Ask>Reminders</Ask>
                <Reminders value={f.reminders ?? DEFAULT_REMINDERS[f.what === 'movie_night' ? 'movie_night' : 'date_day']} onChange={(reminders) => set({ reminders })} />
              </>
            )}
          </div>
        )}
        {note && <p className={cx(ui.faint, css.note)}>{note}</p>}
        <Btn type="submit" block size="lg" className={css.save} disabled={!valid || busy}>
          Save
        </Btn>
        <div className={css.links}>
          {!more && <TextLink onClick={() => setMore(true)}>More</TextLink>}
          {old && (
            <TextLink quiet onClick={() => void remove()}>
              Delete this plan
            </TextLink>
          )}
        </div>
      </form>
    </CardPage>
  );
}

function Seg<T extends string | boolean>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className={css.seg} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? css.on : undefined} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
