import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx } from '../../components/kit';
import { isAndroid } from '../../platform/native';
import { requestNotificationPermission } from '../../platform/notifications';
import { openBackground, openReach } from '../../platform/phone';
import { testWatch } from '../../platform/watch';
import { BECAUSE, whyOf } from '../../content/watchWords';
import type { ReachRow } from '../../rules/reach';
import { Group, More, Say } from './parts';
import { saidNever, sayNever, useReach } from './reach';
import css from './settings.module.css';

/** "Make sure it reaches me" (docs/FEATURE-ROUND-4.md § 13): what is missing, with a way to mend it, and a test. */
export function ReachPage() {
  const { rows, check } = useReach();
  if (!isAndroid()) return <Group label="Make sure it reaches me"><Say>This is about your phone. Open it there.</Say></Group>;
  if (!rows) return <Group label="Make sure it reaches me"><Say>Looking…</Say></Group>;
  const open = rows.filter((r) => !r.ok);
  const fine = rows.filter((r) => r.ok);
  return (
    <Group label="Make sure it reaches me">
      {open.length ? <ul className={css.checks} aria-label="Missing">{open.map((r) => <Row key={r.id} r={r} check={check} />)}</ul> : <Say>All good. Your reminders reach you.</Say>}
      <Test />
      {fine.length > 0 && (
        <More label={open.length ? 'What is fine' : 'What I looked at'}>
          <ul className={css.checks} aria-label="Fine">
            {fine.map((r) => <Row key={r.id} r={r} check={check} />)}
          </ul>
        </More>
      )}
    </Group>
  );
}

function Row({ r, check }: { r: ReachRow; check: () => Promise<void> }) {
  const fix = async () => {
    if (r.id === 'notes' && (await requestNotificationPermission()) === 'granted') return check();
    if (r.id === 'battery') return openBackground();
    return openReach(r.id === 'exact' ? 'exact' : r.id === 'live' ? 'live' : r.id === 'never' ? 'samsung' : 'app');
  };
  return (
    <li className={cx(css.reach, !r.ok && css.open)}>
      <span className={css.mark} data-state={r.ok ? 'ok' : 'no'} role="img" aria-label={r.ok ? 'Yes' : 'Not yet'}>
        {r.ok && <Icon name="tick" size={15} />}
      </span>
      <span>
        <b>{r.label}</b>
        {!r.ok && <small>{r.todo}</small>}
      </span>
      {!r.ok && r.fix && (
        <span className={css.reachDo}>
          <Btn ghost aria-label={`${r.fix}: ${r.label}`} onClick={() => void fix()}>
            {r.fix}
          </Btn>
          {r.id === 'never' && (
            <Btn line aria-label="Done: it is ticked there" onClick={() => (sayNever(!saidNever()), void check())}>
              Done
            </Btn>
          )}
        </span>
      )}
    </li>
  );
}

/** One to the phone and one to the watch, on the way of a real reminder. */
function Test() {
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    setSaid(null);
    const why = whyOf(await testWatch(true));
    setBusy(false);
    setSaid(why ? `The phone should ring now. ${BECAUSE[why]}` : 'Both should have buzzed now.');
  };
  return (
    <>
      <Btn block className={css.yes} onClick={() => void go()} disabled={busy}>
        {busy ? 'Sending…' : 'Send me a test'}
      </Btn>
      <p className={css.quiet} role="status">
        {said ?? 'One to this phone and one to your watch.'}
      </p>
    </>
  );
}
