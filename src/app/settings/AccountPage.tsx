import { useId, useState } from 'react';
import { Row } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { useHidden } from '../../data/onlyMine';
import { useSettings } from '../../data/hooks';
import { partnerName } from '../../rules/partner';
import { signOut, syncNow, useSync, type SyncStatus } from '../../data/sync/syncStore';
import { AccountSheet } from '../AccountSheet';
import { ButtonRow, Group, ValueRow } from './parts';
import { agoWords } from './StepsCard';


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
      return `Can’t reach your account right now. ${pending ? `Your changes are safe here and go up by themselves, ${waiting}` : 'Your changes are safe here and go up by themselves'}.`;
    case 'signed-out':
      return 'Not signed in';
    default:
      return 'Everything stays on this device';
  }
}

/** Used in birthdays, notes and reminders; plans never carry a name. */
function PartnerRow() {
  const saved = partnerName(useSettings().partnerName);
  const id = useId();
  return (
    <Row title={<label htmlFor={id}>Partner’s name</label>} small="For birthdays and reminders">
      <input
        id={id}
        key={saved}
        className={ui.input}
        style={{ width: 132, textAlign: 'right' }}
        defaultValue={saved}
        maxLength={40}
        autoComplete="off"
        enterKeyHint="done"
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={(e) => {
          const name = partnerName(e.target.value);
          if (name !== saved) void updateSettings({ partnerName: name });
          else e.target.value = saved;
        }}
      />
    </Row>
  );
}

/** Who is signed in, the last sync, and out again. */
export function AccountPage() {
  const { status, email, pending, lastSyncedAt } = useSync();
  const [signingIn, setSigningIn] = useState(false);
  const hidden = useHidden();
  return (
    <Group label="Account">
      {!hidden && <PartnerRow />}
      {status === 'off' && <ValueRow label="Sync between devices" hint="Sync isn’t set up in this build. Everything stays on this device." value={null} />}
      {status === 'signed-out' && <ButtonRow label="Sync between devices" hint="Sign in to keep phone and laptop the same." action="Sign in" onClick={() => setSigningIn(true)} />}
      {email && (
        <>
          <ValueRow label={email} hint={syncLine(status, pending, lastSyncedAt)} value={null} />
          <ButtonRow label="Phone and laptop" hint="They stay the same by themselves" action="Sync now" disabled={status === 'syncing'} onClick={() => void syncNow()} />
          <ButtonRow label="This device" hint="Your data stays here; it just stops syncing" action="Sign out" onClick={() => void signOut()} />
        </>
      )}
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </Group>
  );
}
