// A time he types: a tap marks all of it, the number keys open. "9", "930", "3p", "9:30 pm" and "21.15" are read;
// anything else goes back to what it was (rules/typedTime.ts).
import { useEffect, useRef, useState } from 'react';
import { isWhole, readTime, type Up } from '../rules/typedTime';
import { cx } from './kit';
import ui from './ui.module.css';
import css from './TimeField.module.css';
import { time12 } from '../rules/clock12';

/** After "9" or "930" it may still go on: read when he stops for so long, or leaves the field. */
const STOPPED_MS = 700;

export function TimeField({ value, up, onTime, label = 'The time', className }: { value: string; up: Up; onTime: (time: string) => void; label?: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const take = (text: string) => {
    const time = readTime(text, up);
    if (time && time !== value) onTime(time);
  };
  const latest = useRef(take);
  useEffect(() => void (latest.current = take));
  useEffect(() => {
    if (draft === null || isWhole(draft)) return;
    const id = setTimeout(() => latest.current(draft), STOPPED_MS);
    return () => clearTimeout(id);
  }, [draft]);
  const leave = () => {
    if (draft !== null) take(draft);
    setDraft(null);
  };
  return (
    <label className={cx(ui.input, css.field, className)}>
      <span>At</span>
      <input
        ref={field}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        value={draft ?? time12(value)}
        aria-label={label}
        enterKeyHint="done"
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          if (isWhole(e.target.value)) take(e.target.value);
        }}
        onBlur={leave}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          field.current?.blur();
        }}
      />
    </label>
  );
}
