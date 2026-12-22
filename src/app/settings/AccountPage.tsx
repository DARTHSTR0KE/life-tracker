import { useState } from 'react';
import { Face } from '../../characters/Person';
import { Btn, cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { signOut, syncNow, useSync, type SyncStatus } from '../../data/sync/syncStore';
import { AccountSheet } from '../AccountSheet';
import { pageTo } from './pages';
import { agoWords } from './StepsCard';
import { Row } from './parts';
import css from './settings.module.css';

const OWNER = 'Rohit';

export function syncLine(status: SyncStatus, pending: number, lastSyncedAt: string | null): string {
  const waiting = pending === 1 ? '1 change waiting' : `${pending} changes waiting`;
  switch (status) {
    case 'syncing':
      return 'Syncing…';
    case 'synced':
      return `Synced ${lastSyncedAt ? agoWords(lastSyncedAt, new Date()) : ''}${pending ? `, ${waiting}` : ''}`.trim();
    case 'offline':
      return pending ? `Offline, ${waiting}. They go up when you’re back online.` : 'Offline. Changes go up when you’re back online.';
    case 'error':
      return pending ? `Couldn’t reach the server, ${waiting}. Trying again soon.` : 'Couldn’t reach the server. Trying again soon.';
    case 'signed-out':
      return 'Not signed in';
    default:
      return 'Everything stays on this device';
  }
}

/** Always the first thing in Settings: who is signed in, and the last sync. */
export function AccountStrip({ on }: { on?: boolean }) {
  const { status, pending, lastSyncedAt } = useSync();
  return (
    <Link to={pageTo('account')} className={cx(ui.big, css.strip, on && css.stripOn)} aria-current={on ? 'page' : undefined}>
      <span className={css.stripFace}>
        <Face size={46} />
      </span>
      <span className={ui.grow}>
        <span className={css.stripName}>{OWNER}</span>
        <span className={cx(css.stripSync, status === 'synced' && css.works)}>{syncLine(status, pending, lastSyncedAt)}</span>
      </span>
      <Icon name="chev" size={18} />
    </Link>
  );
}

export function AccountPage() {
  const { status, email, pending, lastSyncedAt } = useSync();
  const [signingIn, setSigningIn] = useState(false);
  return (
    <>
      {status === 'off' && <Row label="Sync between devices" hint="Sync isn’t set up in this build. Everything stays on this device." />}
      {status === 'signed-out' && (
        <Row label="Sync between devices" hint="Sign in to keep phone and laptop the same.">
          <Btn size="mid" onClick={() => setSigningIn(true)}>
            Sign in
          </Btn>
        </Row>
      )}
      {email && (
        <>
          <Row label={email} hint={syncLine(status, pending, lastSyncedAt)} />
          <Row label="Phone and laptop" hint="They stay the same by themselves">
            <Btn size="mid" disabled={status === 'syncing'} onClick={() => void syncNow()}>
              Sync now
            </Btn>
          </Row>
          <Row label="This device" hint="Your data stays here; it just stops syncing">
            <Btn size="mid" ghost onClick={() => void signOut()}>
              Sign out
            </Btn>
          </Row>
        </>
      )}
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </>
  );
}
