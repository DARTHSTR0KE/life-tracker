// Cards that come up in the morning and during the day: when to bring something back, and the finish line.
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Option, Options } from '../../components/rows';
import { TimeField } from '../../components/TimeField';
import ui from '../../components/ui.module.css';
import { askWhere, FINISH, said, SAY } from '../../content/mentor';
import type { Task } from '../../data/db';
import { holdTask } from '../../data/mentorRepo';
import { addDays } from '../../rules/day';
import type { Enough, MTask } from '../../rules/mentor';
import { dayFor, momentAt, ownStart } from '../../rules/typedTime';
import { whenBack } from '../taskLabels';
import { briefDay } from '../useDay';
import { Field } from '../WhenPicker';
import { useLine } from './lines';
import { About, Next } from './parts';
import css from './mentor.module.css';
import type { Mentor } from './useMentor';

/** "Something came up": when it comes back, also at a time of his own, and one line where he was. */
export function CameUp({ m, task, quiet, onHeld, back }: { m: Mentor; task: Task; /** Nothing was going on yet ("Not now"). */ quiet?: boolean; onHeld: () => void; back?: () => void }) {
  const [when, setWhen] = useState<string | null>(null);
  const [own, setOwn] = useState(() => ownStart(m.d.day, m.d.clockMin));
  const [line, setLine] = useState(quiet ? '' : (task.hold_line ?? ''));
  const came = useLine(m.world, 'came', `page ${task.id} ${m.d.day}`);
  const tomorrow = addDays(m.d.day, 1);
  const other = own.day !== m.d.day && own.day !== tomorrow ? own.day : null;
  /** A time that has passed today is tomorrow. */
  const at = (day: string, time: string) => setOwn({ day: day === m.d.day ? dayFor(time, day, m.d.clockMin) : day, time });
  const moment = when === 'own' ? momentAt(own.day, own.time) : m.holdTimes.find((h) => h.key === when)?.moment;
  return (
    <CardPage picture="mentor" back={back} say={quiet ? 'All right. When do I bring it back?' : came}>
      <About title={task.title} />
      <div className={cx(ui.chips, css.chips)} role="radiogroup" aria-label="When it comes back">
        {m.holdTimes.map((h) => (
          <button key={h.key} type="button" role="radio" aria-checked={h.key === when} className={cx(ui.chip, h.key === when && ui.chipOn)} onClick={() => setWhen(h.key)}>
            {h.label}, {h.clock}
          </button>
        ))}
        <button type="button" role="radio" aria-checked={when === 'own'} className={cx(ui.chip, when === 'own' && ui.chipOn)} onClick={() => setWhen('own')}>
          My own time
        </button>
      </div>
      {when === 'own' && (
        <div className={css.own}>
          <div className={ui.chips} role="radiogroup" aria-label="Which day">
            {[{ day: m.d.day, label: 'Today' }, { day: tomorrow, label: 'Tomorrow' }].map((x) => (
              <button key={x.day} type="button" role="radio" aria-checked={x.day === own.day} className={cx(ui.chip, x.day === own.day && ui.chipOn)} onClick={() => at(x.day, own.time)}>
                {x.label}
              </button>
            ))}
            <Field type="date" label="Pick a day" min={m.d.day} value={other} show={other ? briefDay(other) : null} onPick={(day) => at(day, own.time)} />
          </div>
          <TimeField up={own.day === m.d.day ? m.d.up : { ...m.d.up, now: m.d.up.wake, to: m.d.up.wake + 1440 }} value={own.time} onTime={(time) => at(own.day, time)} className={css.ownTime} />
        </div>
      )}
      {!quiet && (
        <>
          <Ask htmlFor="hold-line">Where are you right now?</Ask>
          <input id="hold-line" className={ui.input} maxLength={60} value={line} placeholder="One line, to get back in" autoComplete="off" enterKeyHint="done" onChange={(e) => setLine(e.target.value)} />
        </>
      )}
      <Btn
        block
        size="lg"
        className={css.button}
        disabled={!moment}
        onClick={async () => {
          await holdTask(task.id, moment!, line);
          onHeld();
        }}
      >
        {moment ? 'Hold it for me' : 'Pick a time'}
      </Btn>
    </CardPage>
  );
}

/** [29] It is held. */
export function Held({ m, task, onGo, go = 'Back to Today', morning }: { m: Mentor; task: Task; onGo?: () => void; go?: string; morning?: boolean }) {
  const navigate = useNavigate();
  const at = task.hold_at ?? new Date().toISOString();
  const back = whenBack(at, m.d.day);
  const today = !back.includes(',');
  return (
    <CardPage picture="chai" back={() => navigate('/')} say={`Got it. ${back}.`} sub={today ? askWhere(m.d.settings.asks) : 'Off your mind till then.'}>
      <Next lead={back.split(', ').at(-1)!} title={task.title} small={task.hold_line ? `You were at: ${task.hold_line}` : today ? undefined : back.split(',')[0]} />
      <Btn block size="lg" className={css.button} onClick={onGo ?? (() => navigate('/'))}>
        {go}
      </Btn>
      {!morning && <TextLink className={css.link} to="/plan/one">What else is there?</TextLink>}
    </CardPage>
  );
}

/** [23] The finish line before the start. */
export function FinishLine({ m, task, back, onPick, top }: { m: Mentor; task: MTask; back: () => void; onPick: (e: Enough) => void; top?: ReactNode }) {
  return (
    <CardPage picture="mentor" back={back} top={top} say={SAY.enough[m.world]} sub={`Choose the finish line for ${said(task.title)} before you start.`}>
      <Options>
        {FINISH.map((f) => (
          <Option key={f.code} icon={f.icon} onClick={() => onPick(f.code)}>
            {f.words}
          </Option>
        ))}
      </Options>
    </CardPage>
  );
}
