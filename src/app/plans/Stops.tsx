// The stops of a day: a list, and one stop to add or change.
import { useId, useState } from 'react';
import { Btn, TextLink } from '../../components/kit';
import { Ask, Row, Switch } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { PlanStop } from '../../data/db';
import { sunTimes } from '../../rules/sun';
import { seesSunset } from '../../rules/outing';
import { minToHm } from '../../rules/route';
import { sortPlan } from '../../rules/specialDays';
import { Field } from '../WhenPicker';
import css from './plan.module.css';
import { time12 } from '../../rules/clock12';

const FILM = /movie|film|cinema/i;
/** To start with when nothing is there yet. */
const FIRST = [
  { time: '11:00', title: 'Brunch' },
  { time: '14:30', title: 'A film' },
  { time: '18:00', title: 'Walk and coffee' },
  { time: '20:00', title: 'Dinner' },
];

/** What stands at the end of a stop: tickets, the place, or when the sun sets there. */
export function stopNote(s: PlanStop, day: string): string {
  if (s.tickets) return 'tickets booked';
  if (s.tickets === false) return 'no tickets yet';
  const sunset = minToHm(sunTimes(day).set);
  return s.place || (seesSunset(s.title, s.time, sunset) ? `sunset ${time12(sunset)}` : '');
}

/** `change` gets the whole new list. */
export function Stops({ stops, day, change, adding, onAdded, link }: { stops: PlanStop[]; day: string; change: (stops: PlanStop[]) => void; /** The sheet for a new stop is open. */ adding: boolean; onAdded: () => void; link?: () => void }) {
  const [open, setOpen] = useState<PlanStop | null>(null);
  const put = (s: PlanStop) => change(sortPlan(stops.some((x) => x.id === s.id) ? stops.map((x) => (x.id === s.id ? s : x)) : [...stops, s]));
  return (
    <>
      {stops.length > 0 ? (
        <ul className={css.rows} aria-label="Stops">
          {stops.map((s) => (
            <li key={s.id}>
              <button type="button" className={css.stop} onClick={() => setOpen(s)}>
                <span className={css.time}>{s.time && time12(s.time)}</span>
                <span className={css.words}>{s.title}</span>
                <span className={css.end}>{stopNote(s, day)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={`${ui.chips} ${css.chips}`} role="group" aria-label="Something to start with">
          {FIRST.map((f) => (
            <button key={f.title} type="button" className={ui.chip} onClick={() => put({ id: crypto.randomUUID(), place: '', ...f, tickets: FILM.test(f.title) ? false : null })}>
              {f.title}
            </button>
          ))}
        </div>
      )}
      {link && (
        <TextLink icon="plus" className={css.stopLink} onClick={link}>
          Add a stop
        </TextLink>
      )}
      {(open || adding) && (
        <StopSheet
          key={open?.id ?? 'new'}
          stop={open}
          onClose={() => (open ? setOpen(null) : onAdded())}
          onSave={put}
          onRemove={(id) => change(stops.filter((s) => s.id !== id))}
        />
      )}
    </>
  );
}

function StopSheet({ stop, onClose, onSave, onRemove }: { stop: PlanStop | null; onClose: () => void; onSave: (s: PlanStop) => void; onRemove: (id: string) => void }) {
  const [title, setTitle] = useState(stop?.title ?? '');
  const [time, setTime] = useState(stop?.time ?? null);
  const [place, setPlace] = useState(stop?.place ?? '');
  const [tickets, setTickets] = useState<boolean | null>(stop?.tickets ?? null);
  const id = useId();
  const save = () => {
    if (!title.trim()) return;
    // A film asks for tickets by itself.
    onSave({ ...stop, id: stop?.id ?? crypto.randomUUID(), title: title.trim(), time, place: place.trim(), tickets: tickets ?? (!stop && FILM.test(title) ? false : null) });
    onClose();
  };
  return (
    <Sheet open title={stop ? 'Change this stop' : 'Add a stop'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Ask htmlFor={`${id}t`}>What?</Ask>
        <input id={`${id}t`} className={`${ui.input} ${css.field}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lunch by the water" maxLength={80} autoComplete="off" autoFocus={!stop} />
        <Ask>When?</Ask>
        <div className={`${ui.chips} ${css.chips}`}>
          <Field type="time" label="Pick a time" value={time} show={time && time12(time)} onPick={setTime} />
          {time && (
            <button type="button" className={ui.chip} onClick={() => setTime(null)}>
              No time
            </button>
          )}
        </div>
        <Ask htmlFor={`${id}p`}>Where?</Ask>
        <input id={`${id}p`} className={`${ui.input} ${css.field}`} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Not needed" maxLength={80} autoComplete="off" />
        <div className={css.more}>
          <Row title="Tickets booked">
            <Switch on={!!tickets} label="Tickets booked" onChange={setTickets} />
          </Row>
        </div>
        <Btn type="submit" block size="lg" className={css.save} disabled={!title.trim()}>
          {stop ? 'Save' : 'Add it'}
        </Btn>
        {stop && (
          <div className={css.links}>
            <TextLink
              quiet
              onClick={() => {
                onRemove(stop.id);
                onClose();
              }}
            >
              Take it off
            </TextLink>
          </div>
        )}
      </form>
    </Sheet>
  );
}
