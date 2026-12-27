// Cards that come up in the morning and during the day: when to bring something back, and the finish line.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Option, Options } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { askWhere, FINISH, said, SAY } from '../../content/mentor';
import type { Task } from '../../data/db';
import { holdTask } from '../../data/mentorRepo';
import type { Enough, MTask } from '../../rules/mentor';
import { whenBack } from '../taskLabels';
import type { ReactNode } from 'react';
import { About, Next } from './parts';
import css from './mentor.module.css';
import { useTell } from './tell';
import type { Mentor } from './useMentor';

/** [28] "Something came up": when it comes back, and one line where he was. */
export function CameUp({ m, task, quiet, onHeld, back }: { m: Mentor; task: Task; /** Nothing was going on yet ("Not now"). */ quiet?: boolean; onHeld: () => void; back?: () => void }) {
  useTell('came', task.id);
  const [when, setWhen] = useState<string | null>(null);
  const [line, setLine] = useState(quiet ? '' : (task.hold_line ?? ''));
  const chosen = m.holdTimes.find((h) => h.key === when);
  return (
    <CardPage picture="mentor" back={back} say={quiet ? 'All right. When do I bring it back?' : SAY.came[m.world]}>
      <About title={task.title} />
      <div className={cx(ui.chips, css.chips)} role="radiogroup" aria-label="When it comes back">
        {m.holdTimes.map((h) => (
          <button key={h.key} type="button" role="radio" aria-checked={h.key === when} className={cx(ui.chip, h.key === when && ui.chipOn)} onClick={() => setWhen(h.key)}>
            {h.label}, {h.clock}
          </button>
        ))}
      </div>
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
        disabled={!chosen}
        onClick={async () => {
          await holdTask(task.id, chosen!.moment, line);
          onHeld();
        }}
      >
        {chosen ? 'Hold it for me' : 'Pick a time'}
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
