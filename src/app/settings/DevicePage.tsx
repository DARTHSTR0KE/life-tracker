import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { autostartEnabled, isDesktop, setAutostart, showPanel } from '../../platform/desktop';
import { requestHealthAccess } from '../../platform/health';
import { isAndroid } from '../../platform/native';
import { requestNotificationPermission } from '../../platform/notifications';
import { addWidget, openAppSettings, type PinWidget } from '../../platform/phone';
import { useCalendarAccess } from './CalendarPage';
import { pageTo } from './pages';
import { Part, Row, SwitchRow, ValueButton } from './parts';
import { usePhoneState } from './usePhoneState';
import css from './settings.module.css';

/** One thing Android can allow: a tick when it does, a word to tap when it doesn't. */
export function MayUse({ label, hint, ok, icon, action, onAction }: { label: string; hint: ReactNode; ok: boolean | null; icon: IconName; action: string; onAction: () => void }) {
  return (
    <div className={css.row}>
      <span className={cx(css.may, ok ? css.mayYes : ok === false && css.mayNo)}>{ok ? <Icon name="tick" size={16} weight={3} /> : <Icon name={icon} size={16} />}</span>
      <div className={ui.grow}>
        <div className={css.name}>{label}</div>
        <div className={ui.faint}>{hint}</div>
      </div>
      {ok === false && (
        <TextLink onClick={onAction} label={`${action}: ${label}`}>
          {action}
        </TextLink>
      )}
    </div>
  );
}

const WIDGETS: { kind: PinWidget; name: string; hint: string }[] = [
  { kind: 'day', name: 'Today', hint: 'Habits, tasks and what Ro is doing' },
  { kind: 'dateday', name: 'Date day', hint: 'The next day for the two of you' },
  { kind: 'together', name: 'Days together', hint: 'Counting up' },
];

function PhonePage() {
  const navigate = useNavigate();
  const { access } = useCalendarAccess();
  const st = useSettings();
  const { health, setHealth, notify, setNotify } = usePhoneState();
  const [sheet, setSheet] = useState<'widgets' | 'note' | null>(null);
  const [cannot, setCannot] = useState(false);
  const icon = (patch: Partial<typeof st.appIcon>) => updateSettings({ appIcon: { ...st.appIcon, ...patch } });
  return (
    <>
      <Part title="What the app may use">
        <MayUse
          label="Notifications"
          icon="bell"
          ok={notify === null ? null : notify === 'granted'}
          hint={notify === null ? 'Checking…' : notify === 'granted' ? 'On' : 'For reminders'}
          action="Allow"
          onAction={async () => {
            const now = notify === 'denied' ? notify : await requestNotificationPermission();
            setNotify(now);
            // Android asks only once: after a no, its own page is the way.
            if (now === 'denied') void openAppSettings();
          }}
        />
        <MayUse
          label="Steps"
          icon="steps"
          ok={health === null ? null : health.kind === 'granted' && health.background}
          hint={health === null ? 'Checking…' : health.kind === 'unavailable' ? 'Health Connect isn’t ready on this phone' : health.kind === 'granted' && !health.background ? 'On, but not in the background' : 'Read only, also in the background'}
          action="Allow"
          onAction={async () => setHealth(await requestHealthAccess())}
        />
        <MayUse label="Calendar" icon="cal" ok={access && access.read && access.write} hint={access === null ? 'Checking…' : access.read && access.write ? 'Shows your events, adds your plans' : 'For your events and plans'} action="Allow" onAction={() => navigate(pageTo('calendar'))} />
      </Part>
      <Part title="App icon">
        <SwitchRow label="Follows my theme" on={st.appIcon.followTheme} onChange={(followTheme) => icon({ followTheme })} />
        <SwitchRow label="Changes on special days" on={st.appIcon.specialDays} onChange={(specialDays) => icon({ specialDays })} />
      </Part>
      <Part title="Home screen">
        <Row label="Widgets" hint="Today, Date day, Days together">
          <ValueButton label="Add a widget" onClick={() => setSheet('widgets')}>
            Add
          </ValueButton>
        </Row>
        <Row label="Quick note button">
          <ValueButton label="Set up the quick note button" onClick={() => setSheet('note')}>
            Set up
          </ValueButton>
        </Row>
      </Part>
      <Sheet open={sheet === 'widgets'} title="Add a widget" onClose={() => setSheet(null)}>
        {WIDGETS.map((w) => (
          <Row key={w.kind} label={w.name} hint={w.hint}>
            <Btn size="mid" ghost aria-label={`Add ${w.name}`} onClick={async () => setCannot(!(await addWidget(w.kind)))}>
              Add
            </Btn>
          </Row>
        ))}
        {cannot && <p className={ui.faint} role="status">Your home screen wants you to do it: hold an empty spot, tap Widgets, then Life Tracker.</p>}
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

/** Windows app: start with Windows, the floating panel. In a browser: the quick note. */
function LaptopPage() {
  const [auto, setAuto] = useState<boolean | null>(null);
  useEffect(() => {
    if (isDesktop()) void autostartEnabled().then(setAuto, () => setAuto(false));
  }, []);
  return (
    <>
      {isDesktop() && (
        <>
          <SwitchRow
            label="Start with Windows"
            hint="The floating panel opens by itself after a restart"
            on={auto === true}
            onChange={async (on) => {
              await setAutostart(on);
              setAuto(await autostartEnabled());
            }}
          />
          <Row label="Floating panel" hint="Ctrl Shift Space opens it with the brain dump ready. × hides it for 30 minutes">
            <ValueButton label="Show the floating panel" onClick={() => void showPanel()}>
              Show
            </ValueButton>
          </Row>
        </>
      )}
      <Row label="Quick note" hint="One line, straight into tasks or notes">
        <Btn size="mid" ghost to="/quick-note" aria-label="Open the quick note">
          Open
        </Btn>
      </Row>
      {!isDesktop() && <p className={ui.faint}>The phone app has widgets, steps and app icons here, and the Windows app has the floating panel.</p>}
    </>
  );
}

export const DevicePage = () => (isAndroid() ? <PhonePage /> : <LaptopPage />);
