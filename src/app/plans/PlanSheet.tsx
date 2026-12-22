import { useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { ScenePic } from '../../components/ScenePic';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { Plan } from '../../data/db';
import { useSettings, useTodayKey } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { addPlan, deletePlan, restorePlan, updatePlan } from '../../data/plansRepo';
import { ruleOf } from '../../data/settings';
import { addToCalendar } from '../../platform/calendar';
import { isAndroid } from '../../platform/native';
import { partnerName } from '../../rules/partner';
import { FRIENDS, KIND_NAME, kindOf, PARTNER, parsePlan, planWords, USUAL_LENGTH, WAY_NAME, WAY_SCENE, wayOf, WAYS, type GoingBy, type PlanKind, type TypedPlan } from '../../rules/planKinds';
import { canLast } from '../../rules/planTime';
import { shift } from '../../rules/myDay';
import { useFeedback } from '../feedback';
import { SwitchRow } from '../settings/parts';
import { SpecialDaySheet } from '../SpecialDaySheet';
import { KIND_ICON, shortDate, weekday } from './planText';
import css from './plans.module.css';

type Kind = PlanKind | 'date';
const FIRST: readonly Kind[] = ['trip', 'movie', 'show', 'dinner', 'friends', 'date'];
const MORE: readonly Kind[] = ['gym', 'wedding', 'comic_con', 'other'];
const nameOf = (k: Kind) => (k === 'date' ? 'Date' : KIND_NAME[k]);

export interface PlanSheetProps {
  open: boolean;
  plan?: Plan;
  initialDate?: string;
  /** Read from what was typed ("flight to Goa 5 Feb 14:35"). */
  typed?: TypedPlan | null;
  /** Words to start with when they weren't understood as a plan. */
  title?: string;
  /** A calendar event to make a plan of. */
  from?: Partial<Plan>;
  /** Above the form (the switch between a task and a plan); gets what was typed. */
  top?: (what: string) => ReactNode;
  onClose: () => void;
}

/** Add or edit a plan. Only what and when are needed; the rest sits behind "More". No points. */
export function PlanSheet({ open, ...rest }: PlanSheetProps) {
  return open ? <Body key={rest.plan?.id ?? 'new'} {...rest} /> : null;
}

function Body({ plan, initialDate, typed, title, from, top, onClose }: Omit<PlanSheetProps, 'open'>) {
  const today = useTodayKey();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const report = useFeedback((st) => st.report);
  const start = plan ?? from;
  const [what, setWhat] = useState(start?.title ?? typed?.title ?? title ?? '');
  const [chosen, setChosen] = useState<Kind | null>(start ? kindOf(start as Plan) : typed ? (typed.date ? 'date' : typed.kind) : null);
  const [way, setWay] = useState<GoingBy | null>(start ? wayOf(start as Plan) : (typed?.going_by ?? null));
  const [day, setDay] = useState(start?.start_date ?? typed?.day ?? initialDate ?? today);
  const [time, setTime] = useState(start?.time ?? typed?.time ?? '');
  const [endDay, setEndDay] = useState(start?.end_date ?? typed?.endDay ?? '');
  const [endTime, setEndTime] = useState(start?.end_time ?? typed?.endTime ?? '');
  const [leave, setLeave] = useState(start?.leave_at ?? '');
  const [place, setPlace] = useState(start?.place ?? '');
  const [who, setWho] = useState<string | null | undefined>(start ? (start.with_name ?? null) : (typed?.with_name ?? undefined));
  const [weekly, setWeekly] = useState(!!start?.repeat_weekly);
  const [bag, setBag] = useState<boolean | null>(plan ? !!plan.bag : null);
  const [more, setMore] = useState(!!(start?.leave_at || start?.place));
  const [allKinds, setAllKinds] = useState(false);
  const [toCalendar, setToCalendar] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  // Until he picks, the words decide: "Goa trip" is a trip, "with Coony" is with Coony.
  const words = planWords(what);
  const kind: Kind = chosen ?? words?.kind ?? 'trip';
  const goingBy = kind === 'trip' ? (way ?? words?.going_by ?? 'flight') : null;
  const said = parsePlan(what, new Date(), partner, ruleOf(settings))?.with_name ?? (new RegExp(`\\bwith ${partner}\\b`, 'i').test(what) ? PARTNER : null);
  const withName = who === undefined ? said : who;
  const packs = kind === 'trip' || kind === 'wedding' || kind === 'comic_con' || kind === 'other';
  const wantsBag = bag ?? kind === 'trip';
  const lasts = kind !== 'date' && canLast(kind) && !weekly;
  const shownKinds = allKinds || (MORE as readonly Kind[]).includes(kind) ? [...FIRST, ...MORE] : FIRST;

  if (kind === 'date') return <SpecialDaySheet open initialKind="date_day" initialDate={day} onClose={onClose} />;

  /** "flight to Goa 5 Feb 14:35": the day and time move to their own boxes. */
  const readWhat = () => {
    if (plan) return;
    const t = parsePlan(what, new Date(), partner, ruleOf(settings));
    if (!t || (!t.day && !t.time)) return;
    setWhat(t.title);
    if (t.day) setDay(t.day);
    if (t.time) setTime(t.time);
    if (t.endDay) setEndDay(t.endDay);
    if (t.endTime) setEndTime(t.endTime);
  };
  const valid = what.trim().length > 0 && !!day;
  const save = async () => {
    if (!valid) return;
    const fields = {
      title: what,
      start_date: day,
      time: time || null,
      end_date: lasts ? endDay || null : null,
      end_time: endTime || null,
      place: place || null,
      kind,
      going_by: goingBy,
      leave_at: leave || null,
      with_name: withName || null,
      repeat_weekly: kind === 'gym' && weekly,
      bag: packs && wantsBag ? (plan?.bag ?? []) : null,
    };
    const saved = plan ? (await updatePlan(plan.id, fields), { ...plan, ...fields }) : await addPlan(fields);
    if (toCalendar && (await addToCalendar(saved)) === 'no-app') {
      setNote('No calendar app answered. The plan is saved here.');
      return;
    }
    onClose();
  };
  const remove = async () => {
    if (!plan) return;
    await deletePlan(plan.id);
    report(NOTHING, { undo: () => restorePlan(plan.id) });
    onClose();
  };
  const usual = time && USUAL_LENGTH[kind] ? shift(time, USUAL_LENGTH[kind]!) : null;
  const everyDay = `Every ${weekday(day)}`;

  return (
    <Sheet open variant="tall" title={plan ? 'Change the plan' : 'Add a plan'} onClose={onClose} closeLabel="Cancel">
      <form
        className={css.form}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {top?.(what)}
        <label className={cx(ui.small, css.box)}>
          <span className={css.boxLabel}>What</span>
          <input className={css.what} value={what} onChange={(e) => setWhat(e.target.value)} onBlur={readWhat} placeholder="Goa with Coony, a concert…" maxLength={80} autoComplete="off" />
        </label>

        <p className={css.label}>What kind</p>
        <div className={css.kinds} role="radiogroup" aria-label="What kind">
          {shownKinds.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={k === kind} className={cx(ui.small, css.kind, k === kind && css.kindOn)} onClick={() => setChosen(k)}>
              <Icon name={k === 'date' ? 'us' : KIND_ICON[k]} size={20} />
              {nameOf(k)}
            </button>
          ))}
          {shownKinds.length === FIRST.length && (
            <button type="button" className={cx(ui.small, css.kind)} onClick={() => setAllKinds(true)}>
              More kinds
            </button>
          )}
        </div>

        {kind === 'trip' && (
          <>
            <p className={css.label}>Going by</p>
            <div className={css.ways} role="radiogroup" aria-label="Going by">
              {WAYS.map((w) => (
                <button key={w} type="button" role="radio" aria-checked={w === goingBy} className={cx(css.way, w === goingBy && css.wayOn)} onClick={() => setWay(w)}>
                  <ScenePic scene={WAY_SCENE[w]} w={106} h={58} />
                  <span>{WAY_NAME[w]}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className={css.two}>
          <WhenBox label={kind === 'trip' ? 'Leaves' : 'Starts'} day={day} time={time} onDay={(d) => d && setDay(d)} onTime={setTime} />
          <WhenBox
            label={kind === 'trip' ? 'Back' : 'Ends'}
            day={lasts ? endDay : null}
            time={endTime}
            min={day}
            onDay={lasts ? setEndDay : undefined}
            onTime={setEndTime}
            noTime={!time && !endDay}
            empty={kind === 'trip' ? 'Same day' : lasts ? 'Same day' : usual ? `About ${usual}` : 'When it’s over'}
          />
        </div>

        <div className={css.switches}>
          {kind === 'gym' && <SwitchRow label="Every week" hint={weekly ? everyDay : undefined} on={weekly} onChange={setWeekly} />}
          <SwitchRow label={isAndroid() ? 'Also add to my phone’s calendar' : 'Also add to my calendar'} hint={isAndroid() ? undefined : 'Saves a small file to open there'} on={toCalendar} onChange={setToCalendar} />
          {packs && <SwitchRow label={plan?.bag ? 'Bag list' : 'Start a bag list'} hint={kind === 'trip' ? 'Pops up the day before' : 'Opens from the plan'} on={wantsBag} onChange={setBag} />}
        </div>

        {!more && (
          <span className={css.more}>
            <TextLink onClick={() => setMore(true)}>More: place, who with, leave home at</TextLink>
          </span>
        )}
        {more && (
          <>
            <p className={css.label}>Who with</p>
            <div className={css.kinds} role="radiogroup" aria-label="Who with">
              {(
                [
                  [null, 'Just me'],
                  [PARTNER, partner],
                  [FRIENDS, 'Friends'],
                  ['', 'Someone else'],
                ] as const
              ).map(([v, label]) => {
                const on = v === '' ? withName !== null && withName !== PARTNER && withName !== FRIENDS : withName === v;
                return (
                  <button key={label} type="button" role="radio" aria-checked={on} className={cx(ui.small, css.kind, on && css.kindOn)} onClick={() => setWho(v === '' && on ? withName : v)}>
                    {label}
                  </button>
                );
              })}
            </div>
            {withName !== null && withName !== PARTNER && withName !== FRIENDS && (
              <label className={cx(ui.small, css.box, css.name)}>
                <span className={css.boxLabel}>Name</span>
                <input className={css.what} value={withName} onChange={(e) => setWho(e.target.value)} maxLength={40} autoComplete="off" />
              </label>
            )}
            <div className={css.two}>
              <WhenBox label="Leave home at" time={leave} onTime={setLeave} empty="Not set" />
              <label className={cx(ui.small, css.box)}>
                <span className={css.boxLabel}>Place</span>
                <input className={css.what} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} autoComplete="off" />
              </label>
            </div>
            {leave && <p className={ui.faint}>A reminder comes 30 minutes before.</p>}
          </>
        )}

        <div className={css.foot}>
          {note && <p className={ui.faint}>{note}</p>}
          <Btn type="submit" block size="lg" icon="tick" disabled={!valid}>
            Save plan
          </Btn>
          {plan && (
            <TextLink quiet onClick={() => void remove()}>
              Delete this plan
            </TextLink>
          )}
        </div>
      </form>
    </Sheet>
  );
}

/** A day and a time in one box ("Fri 5 Feb, 14:35"): each opens the phone's own picker. */
function WhenBox({ label, day, time, min, onDay, onTime, empty, noTime }: { label: string; day?: string | null; time: string; min?: string; onDay?: (d: string) => void; onTime: (t: string) => void; empty?: string; noTime?: boolean }) {
  const show = (e: React.MouseEvent<HTMLInputElement>) => {
    try {
      e.currentTarget.showPicker();
    } catch {
      /* the field itself still works */
    }
  };
  const set = !!(onDay ? day && min !== undefined : time);
  return (
    <div className={cx(ui.small, css.box)}>
      <span className={css.boxLabel}>{label}</span>
      <span className={css.when}>
        {onDay && (
          <span className={css.pick}>
            <span aria-hidden className={day ? undefined : css.soft}>
              {day ? shortDate(day) : empty}
            </span>
            <input type="date" aria-label={`${label}: day`} value={day ?? ''} min={min} onClick={show} onChange={(e) => onDay(e.target.value)} />
          </span>
        )}
        {!noTime && (
          <>
            {onDay && <span aria-hidden>,&nbsp;</span>}
            <span className={css.pick}>
              <span aria-hidden className={time ? undefined : css.soft}>
                {time || (onDay ? 'time?' : (empty ?? 'time?'))}
              </span>
              <input type="time" aria-label={`${label}: time`} value={time} onClick={show} onChange={(e) => onTime(e.target.value)} />
            </span>
          </>
        )}
      </span>
      {set && (min !== undefined || !onDay) && (
        <button
          type="button"
          className={css.clear}
          aria-label={`Clear ${label}`}
          onClick={() => {
            onDay?.('');
            onTime('');
          }}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}
