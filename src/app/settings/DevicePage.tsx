import { useState } from 'react';
import { Btn } from '../../components/kit';
import { GoRow } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import { updateSettings } from '../../data/base';
import { useNow, useSettings } from '../../data/hooks';
import { signOut, useSync } from '../../data/sync/syncStore';
import { isDesktop, showPanel } from '../../platform/desktop';
import { openHealthConnectSettings, requestHealthAccess } from '../../platform/health';
import { isAndroid } from '../../platform/native';
import { requestNotificationPermission } from '../../platform/notifications';
import { addWidget, openAppSettings, openBackground, type PinWidget } from '../../platform/phone';
import { AccountSheet } from '../AccountSheet';
import { useSaveCopy } from './BottomPages';
import { StartsWithWindows } from './LookPage';
import { pageTo } from './pages';
import { ButtonRow, Group, More, Say, SwitchRow, ValueRow } from './parts';
import { agoWords } from './StepsCard';
import { usePhoneState } from './usePhoneState';
import css from './settings.module.css';

const WIDGETS: { kind: PinWidget; name: string; hint: string }[] = [
  { kind: 'now', name: 'Now', hint: 'What is on, with a tick' },
  { kind: 'plan', name: 'Next plan', hint: 'What you have planned next' },
  { kind: 'habits', name: 'Your four habits', hint: 'Tick push-ups and the plank there' },
  { kind: 'note', name: 'Quick note', hint: 'Jot something down' },
];

/** What Android allows: a switch asks for it; once it is on, only Android itself can take it back. */
function MayUse() {
  const { health, setHealth, notify, setNotify, background } = usePhoneState();
  const steps = health?.kind === 'granted';
  return (
    <>
      <SwitchRow
        label="Steps from your watch"
        hint={health?.kind === 'unavailable' ? 'Health Connect isn’t ready on this phone' : steps && !health.background ? 'Only while the app is open' : undefined}
        on={steps}
        onChange={async (on) => (on || (steps && !health.background) ? setHealth(await requestHealthAccess()) : void openHealthConnectSettings())}
      />
      <SwitchRow
        label="Notifications"
        on={notify === 'granted'}
        onChange={async (on) => {
          const now = on && notify !== 'denied' ? await requestNotificationPermission() : notify;
          setNotify(now);
          // Android asks only once: after a no, and to switch them off, its own page is the way.
          if (!on || now === 'denied') void openAppSettings();
        }}
      />
      <SwitchRow
        label="Let it run in the background"
        hint={background?.blocked ? 'Android stops it now. Tap Battery there, then Unrestricted' : background?.free ? 'So it hears the laptop while it is closed' : 'Android may let it wait. Then the laptop reaches it later'}
        on={!!background?.free}
        onChange={() => void openBackground()}
      />
    </>
  );
}

function PhoneMore() {
  const st = useSettings();
  const [sheet, setSheet] = useState<'widgets' | 'note' | null>(null);
  const [cannot, setCannot] = useState(false);
  const icon = (patch: Partial<typeof st.appIcon>) => updateSettings({ appIcon: { ...st.appIcon, ...patch } });
  return (
    <>
      <SwitchRow label="App icon follows my world" on={st.appIcon.followTheme} onChange={(followTheme) => icon({ followTheme })} />
      <SwitchRow label="App icon changes on special days" on={st.appIcon.specialDays} onChange={(specialDays) => icon({ specialDays })} />
      <ButtonRow label="Widgets" hint="For your home screen" action="Add" say="Add a widget" onClick={() => setSheet('widgets')} />
      <ButtonRow label="Quick note button" action="Set up" say="Set up the quick note button" onClick={() => setSheet('note')} />
      <Sheet open={sheet === 'widgets'} title="Add a widget" onClose={() => setSheet(null)}>
        {WIDGETS.map((w) => (
          <ButtonRow key={w.kind} label={w.name} hint={w.hint} action="Add" say={`Add ${w.name}`} onClick={async () => setCannot(!(await addWidget(w.kind)))} />
        ))}
        {cannot && <Say quiet>Your home screen wants you to do it: hold an empty spot, tap Widgets, then Life Tracker.</Say>}
      </Sheet>
      <Sheet open={sheet === 'note'} title="Quick note button" onClose={() => setSheet(null)}>
        <ul className={css.how}>
          <li>
            <b>Home screen:</b> drag the Quick note icon from your list of apps.
          </li>
          <li>
            <b>Side button:</b> in Android settings, Apps, Default apps, Digital assistant app, pick Life Tracker. Then hold the side button.
          </li>
          <li>
            <b>Lock screen:</b> in Android settings, Lock screen, Shortcuts, pick Quick note.
          </li>
        </ul>
        <Btn block to="/quick-note">
          Try it
        </Btn>
      </Sheet>
    </>
  );
}

/** This phone (or laptop): what it may use, what is saved, and the account. */
export function DevicePage() {
  const { status, email, pending, lastSyncedAt } = useSync();
  const now = useNow(30_000);
  const { note, save } = useSaveCopy();
  const [signingIn, setSigningIn] = useState(false);
  const saved = pending ? `${pending} waiting` : lastSyncedAt ? agoWords(lastSyncedAt, now) : 'On this device';
  return (
    <Group label="This device">
      {isAndroid() && <MayUse />}
      {isAndroid() && <GoRow title="Make sure it reaches me" small="What a reminder needs, and a test" to={pageTo('reach')} line />}
      {isDesktop() && <StartsWithWindows />}
      {isDesktop() && <ButtonRow label="The pop-up" hint="Ctrl Shift Space opens it, ready to type. × hides it for 30 minutes" action="Show" say="Show the pop-up" onClick={() => void showPanel()} />}
      <ValueRow label="Use it without internet" hint="It catches up when you are back" value="Always" />
      <ValueRow label="Everything saved" hint={status === 'error' ? 'It can’t reach the server right now, and tries again by itself' : undefined} value={saved} />
      <ButtonRow label="Save a copy" hint={note ?? 'A file you can keep'} action="Save" say="Save a copy" onClick={() => void save()} />
      {email ? <GoRow title="Sign out" small="Nothing is lost" onClick={() => void signOut()} line /> : status === 'signed-out' ? <GoRow title="Sign in" small="To keep phone and laptop the same" onClick={() => setSigningIn(true)} line /> : null}
      <More>
        {isAndroid() && <PhoneMore />}
        {!isAndroid() && <GoRow title="Quick note" small="One line, straight into tasks or notes" to="/quick-note" line />}
        <GoRow title="Account and sync" small={email ?? undefined} to={pageTo('account')} line />
        <GoRow title="Back up" small="Save everything, or bring a file back" to={pageTo('backup')} line />
        <GoRow title="Report a problem" to={pageTo('problem')} line />
        <GoRow title="About" to={pageTo('about')} line />
      </More>
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </Group>
  );
}
