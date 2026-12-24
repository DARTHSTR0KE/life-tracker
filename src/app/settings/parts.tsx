// What every settings page is made of: glass cards with rows, a name on the left and its switch,
// steps or value on the right. What the drawn pages leave out sits under a last row, "More".
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { Card } from '../../components/Page';
import { End, Row as BaseRow, SmallBtn, Stepper, Switch } from '../../components/rows';
import { plainTime, shift } from '../../rules/myDay';
import css from './settings.module.css';

export { SmallBtn } from '../../components/rows';

export const Row = ({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children?: ReactNode }) => (
  <BaseRow title={label} small={hint}>
    {children}
  </BaseRow>
);
/** A card with a name, and one without. */
export const Part = ({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) => (
  <Card title={title} note={note}>
    {children}
  </Card>
);
export const Group = ({ label, children }: { label: string; children: ReactNode }) => <Card label={label}>{children}</Card>;
/** Plain words in a card. */
export const Say = ({ children, quiet }: { children: ReactNode; quiet?: boolean }) => <p className={cx(css.say, quiet && css.quiet)}>{children}</p>;

/** The last row of a page: opens what the page doesn't show. */
export function More({ label = 'More', note, open: first = false, children }: { label?: string; note?: ReactNode; open?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(first);
  return (
    <>
      <button type="button" className={css.fold} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{label}</span>
        {note && <span className={css.foldNote}>{note}</span>}
        <span className={cx(css.arrow, open && css.arrowUp)}>
          <Icon name="down" size={17} />
        </span>
      </button>
      {open && <div className={css.inside}>{children}</div>}
    </>
  );
}

export const SwitchRow = ({ label, hint, on, onChange, disabled }: { label: string; hint?: ReactNode; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <Row label={label} hint={hint}>
    <Switch on={on} label={label} onChange={onChange} disabled={disabled} />
  </Row>
);
export const ButtonRow = ({ label, hint, action, say, onClick, disabled }: { label: string; hint?: ReactNode; action: string; /** For screen readers, when the word alone is not enough. */ say?: string; onClick: () => void; disabled?: boolean }) => (
  <Row label={label} hint={hint}>
    <SmallBtn onClick={onClick} label={say} disabled={disabled}>
      {action}
    </SmallBtn>
  </Row>
);
export const ValueRow = ({ label, hint, value }: { label: string; hint?: ReactNode; value: ReactNode }) => (
  <Row label={label} hint={hint}>
    <End>{value}</End>
  </Row>
);

/** Shows a change at once and saves it a moment after the last one, so quick taps never overwrite each other. */
const SETTLE_MS = 500;
function useSettle<T>(value: T, onChange: (v: T) => unknown): [T, (v: T) => void] {
  const [draft, setDraft] = useState<{ v: T } | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ draft, onChange });
  latest.current = { draft, onChange };
  const save = async () => {
    clearTimeout(wait.current);
    const d = latest.current.draft;
    if (d) await latest.current.onChange(d.v);
    // Another tap while it was saving keeps its own number.
    setDraft((now) => (now === d ? null : now));
  };
  const saveNow = useRef(save);
  saveNow.current = save;
  // Leaving the page must not lose the last tap.
  useEffect(() => () => void saveNow.current(), []);
  return [
    draft ? draft.v : value,
    (v) => {
      const next = { v };
      latest.current.draft = next;
      setDraft(next);
      clearTimeout(wait.current);
      wait.current = setTimeout(() => void saveNow.current(), SETTLE_MS);
    },
  ];
}

interface NumberProps {
  label: string;
  hint?: ReactNode;
  value: number;
  onChange: (n: number) => unknown;
  step?: number;
  min?: number;
  max?: number;
  /** The number in words ("10 pages"). Tapping it shows only the number to type. */
  text?: (n: number) => string;
}
/** A number with less and more; the number itself can be typed. */
export function NumberRow({ label, hint, value, onChange, step = 1, min = 1, max = 100_000, text = (n) => n.toLocaleString('en-IN') }: NumberProps) {
  const [shown, set] = useSettle(value, onChange);
  const [typed, setTyped] = useState<string | null>(null);
  const fit = (n: number) => Math.max(min, Math.min(max, n));
  /** 12 and then more by five is 15: the steps stay on round numbers. */
  const go = (dir: 1 | -1) => set(fit(dir > 0 ? (Math.floor(shown / step) + 1) * step : (Math.ceil(shown / step) - 1) * step));
  const words = text(shown);
  return (
    <Row label={label} hint={hint}>
      <Stepper
        label={label}
        less={shown > min ? () => go(-1) : null}
        more={shown < max ? () => go(1) : null}
        value={
          <input
            className={css.typed}
            style={{ width: `${Math.max(3, (typed ?? words).length) + 1.4}ch` }}
            inputMode="numeric"
            aria-label={label}
            value={typed ?? words}
            onFocus={() => setTyped(String(shown))}
            onChange={(e) => setTyped(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
            onBlur={() => {
              if (typed && Number(typed) !== shown) set(fit(Number(typed)));
              setTyped(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
        }
      />
    </Row>
  );
}

/** Writes this long after the last change: typing 1 and 1 on a laptop is one 11:00. */
const TYPE_MS = 700;
/** A time ("9:00"). Tapping opens the phone's own clock; on a laptop you type it. */
export function TimeValue({ value, label, onChange }: { value: string; label: string; onChange: (t: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = useRef(onChange);
  save.current = onChange;
  useEffect(() => () => clearTimeout(wait.current), []);
  const done = (t: string | null) => {
    clearTimeout(wait.current);
    setDraft(null);
    if (t && t !== value) save.current(t);
  };
  return (
    <span className={css.time}>
      <span aria-hidden>{plainTime(draft ?? value)}</span>
      <input
        type="time"
        aria-label={label}
        value={draft ?? value}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            /* the field itself still works */
          }
        }}
        onChange={(e) => {
          const t = e.target.value;
          if (!t) return;
          setDraft(t);
          clearTimeout(wait.current);
          wait.current = setTimeout(() => done(t), TYPE_MS);
        }}
        onBlur={() => done(draft)}
      />
    </span>
  );
}
/** A time with a quarter of an hour less or more; the time itself can be picked. */
export function TimeRow({ label, hint, value, onChange }: { label: string; hint?: ReactNode; value: string; onChange: (t: string) => unknown }) {
  const [shown, set] = useSettle(value, onChange);
  return (
    <Row label={label} hint={hint}>
      <Stepper label={label} less={() => set(shift(shown, -15))} more={() => set(shift(shown, 15))} value={<TimeValue label={label} value={shown} onChange={set} />} />
    </Row>
  );
}

/** One of a list, tapped through with less and more ("Sunday"). */
export function TurnRow<T extends string | number | null>({ label, hint, value, options, onChange }: { label: string; hint?: ReactNode; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => unknown }) {
  const [shown, set] = useSettle(value, onChange);
  const at = Math.max(0, options.findIndex((o) => o.value === shown));
  const to = (by: number) => set(options[(at + by + options.length) % options.length].value);
  return (
    <Row label={label} hint={hint}>
      <Stepper label={label} less={() => to(-1)} more={() => to(1)} value={<output className={css.turn}>{options[at].label}</output>} />
    </Row>
  );
}

/** One of a list, behind its quiet words ("Follows the sun"). */
export function PickRow<T extends string>({ label, hint, value, options, onChange }: { label: string; hint?: ReactNode; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <Row label={label} hint={hint}>
      <span className={css.pick}>
        <span aria-hidden>{options.find((o) => o.value === value)?.label ?? value}</span>
        <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </span>
    </Row>
  );
}
