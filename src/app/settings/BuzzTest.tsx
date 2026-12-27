import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx } from '../../components/kit';
import { buzzMyWatch, type BuzzLine } from './buzz';
import css from './settings.module.css';

const LIVE = { ok: 'Yes', no: 'Not yet', wait: 'Looking' };

/** "Buzz my watch now" (docs/FEATURE-ROUND-3.md § 13): how far a test gets, a line each, with a tick or what to do. */
export function BuzzTest() {
  const [lines, setLines] = useState<BuzzLine[] | null>(null);
  const [busy, setBusy] = useState(false);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => void (here.current = false);
  }, []);
  const go = async () => {
    setBusy(true);
    await buzzMyWatch((l) => here.current && setLines(l));
    if (here.current) setBusy(false);
  };
  return (
    <>
      <Btn block ghost className={css.yes} onClick={() => void go()} disabled={busy}>
        {busy ? 'Buzzing…' : 'Buzz my watch now'}
      </Btn>
      {lines && (
        <ul className={css.checks} aria-live="polite" aria-label="How far it got">
          {lines.map((l) => (
            <li key={l.label} className={cx(l.state !== 'ok' && css.open)}>
              <span className={css.mark} data-state={l.state} role="img" aria-label={LIVE[l.state]}>
                {l.state === 'ok' && <Icon name="tick" size={15} />}
              </span>
              <span>
                {l.label}
                {l.state === 'no' && <small>{l.todo}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
