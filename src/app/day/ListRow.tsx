// One task of the list next to the day: tick, name, how long, a time, and "Take it up now".
import { useState, type PointerEvent as Down } from 'react';
import { Icon } from '../../components/Icon';
import { cx, TextLink, Tick } from '../../components/kit';
import { read12, say12 } from '../../rules/clock12';
import { longer, shorter } from '../../rules/dayPlan';
import { spell } from '../../rules/deck';
import type { PlanTask } from '../../rules/planner';
import { Matters } from '../tasks/TaskRow';
import css from './dayPlan.module.css';

interface Props {
  t: PlanTask;
  wide: boolean;
  /** He holds it. */
  gone?: boolean;
  /** It shows its star (Tasks). */
  star?: boolean;
  /** Phone: tapped, so that the rest of it shows. */
  open?: boolean;
  now: number;
  to: number;
  /** He has just let go of it: that is no click. */
  busy?: () => boolean;
  /** Phone: a tap on its name. */
  onTap?: () => void;
  onDown?: (e: Down<HTMLElement>) => void;
  onLen: (len: number) => void;
  /** False: there is no room there. */
  onTime: (min: number) => boolean;
  onName: (title: string) => void;
  onStart: () => void;
  onDone: () => void;
  onOpen: () => void;
}
export function ListRow({ t, wide, gone, star, open, now, to, busy, onTap, onDown, onLen, onTime, onName, onStart, onDone, onOpen }: Props) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const at = text.trim() ? read12(text, now, to) : null;
  const put = () => {
    if (!text.trim()) return setBad(false);
    if (at === null || !onTime(at)) return setBad(true);
    setText('');
  };
  const called = () => {
    if (name?.trim() && name.trim() !== t.title) onName(name.trim());
    setName(null);
  };
  const small = t.was !== undefined ? `was at ${say12(t.was)}` : t.small;
  const words = (
    <>
      {t.title}
      {small && <small>{small}</small>}
    </>
  );
  const editing = name !== null;
  const len = (
    <span className={css.len}>
      <button type="button" aria-label={`Shorter: ${t.title}`} onClick={() => onLen(shorter(t.len))}>−</button>
      <em>{spell(t.len)}</em>
      <button type="button" aria-label={`Longer: ${t.title}`} onClick={() => onLen(longer(t.len))}>+</button>
    </span>
  );
  const play = !t.lunch && (
    <button type="button" className={css.play} aria-label={`Take up ${t.title} now`} title="Take it up now" onClick={onStart}>
      <Icon name="play" size={18} />
    </button>
  );
  return (
    <div className={cx(css.row, gone && css.gone, open && css.opened)} onPointerDown={onDown} onContextMenu={wide ? undefined : (e) => e.preventDefault()} data-row={t.id}>
      {t.lunch ? <span /> : <span className={css.tick}><Tick done={false} size={26} label={t.title} onChange={onDone} /></span>}
      {editing ? (
        <input autoFocus className={css.name} value={name} aria-label="Its name" maxLength={200} onChange={(e) => setName(e.target.value)} onBlur={called} onKeyDown={(e) => (e.key === 'Enter' ? called() : e.key === 'Escape' && (e.stopPropagation(), setName(null)))} />
      ) : wide && !t.lunch ? (
        <span className={css.title}>
          <button type="button" data-drag data-name title="Click to change the name" aria-label={`Change the name of ${t.title}`} onClick={() => !busy?.() && setName(t.title)}>
            {t.title}
          </button>
          {small && <small>{small}</small>}
        </span>
      ) : (
        <button type="button" data-drag data-name className={css.title} aria-expanded={!t.lunch && !!open} onClick={() => !busy?.() && onTap?.()}>
          {words}
        </button>
      )}
      {wide ? play : <span className={css.about}>
          {star && <Matters />}
          {spell(t.len)}
        </span>}
      {(wide || open) && len}
      <span className={css.when}>
        {at !== null && <output>{say12(at)}</output>}
        <input className={cx(css.time, bad && css.bad)} value={text} placeholder={t.at === null ? 'Set time' : say12(t.at)} aria-label={`Time for ${t.title}`} title="Type 330 or 3:30 pm" inputMode={wide ? undefined : 'numeric'} maxLength={8} enterKeyHint="done"
          onChange={(e) => (setText(e.target.value), setBad(false))} onBlur={put} onKeyDown={(e) => (e.key === 'Enter' ? (e.preventDefault(), put()) : e.key === 'Escape' && setText(''))} />
      </span>
      {bad && <p className={css.sorry} role="status">{at === null ? 'Type a time like 330 or 3:30 pm' : 'There is no room there'}</p>}
      {!wide && open && !t.lunch && (
        <span className={css.more}>
          <TextLink icon="play" onClick={onStart}>Take it up now</TextLink>
          <TextLink quiet onClick={onOpen}>Open</TextLink>
        </span>
      )}
    </div>
  );
}
