import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ScreenHeader } from '../components/ScreenHeader';
import { partnerName } from '../rules/partner';
import { Segmented } from '../components/Segmented';
import { ThemePicker } from '../components/ThemeToggle';
import ui from '../components/ui.module.css';
import { updateSettings } from '../data/base';
import { addSampleHistory, resetLocalData } from '../data/habitsRepo';
import { useSettings } from '../data/hooks';
import type { NudgeStyle } from '../data/settings';
import { useVocab } from '../theme/themeStore';
import { AccountGroup } from './AccountGroup';
import { AppIconGroup } from './AppIconGroup';
import { APP_ICON_SWITCHING } from '../rules/appIcon';
import { autostartEnabled, isDesktop, setAutostart, showPanel } from '../platform/desktop';
import { HealthRows, NotificationRow } from './PhoneGroup';
import { isAndroid } from '../platform/native';
import s from './screens.module.css';

function Row({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? `${s.settingRow} ${s.settingWide}` : s.settingRow}>
      <div className={s.grow}>
        <div>{label}</div>
        {hint && <div className={ui.faint}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className={s.group} aria-label={label}>
      <h2 className={s.groupLabel}>{label}</h2>
      <div className={s.groupBody}>{children}</div>
    </section>
  );
}

function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={on ? `${s.switch} ${s.switchOn}` : s.switch} onClick={() => onChange(!on)}>
      <span className={s.knob} />
      <span className={s.switchWord} aria-hidden>
        {on ? 'On' : 'Off'}
      </span>
    </button>
  );
}

function NumberField({ value, label, onChange, min = 1 }: { value: number; label: string; onChange: (n: number) => void; min?: number }) {
  return (
    <input
      className={`${ui.input} ${s.numInput}`}
      inputMode="numeric"
      aria-label={label}
      defaultValue={value}
      key={value}
      onBlur={(e) => {
        const n = Number(e.target.value.replace(/[^\d]/g, ''));
        if (n >= min && n !== value) onChange(n);
      }}
    />
  );
}

/** Windows app only: start with Windows, and bring back the floating panel. */
function DesktopGroup() {
  const [auto, setAuto] = useState<boolean | null>(null);
  useEffect(() => {
    void autostartEnabled().then(setAuto, () => setAuto(false));
  }, []);
  return (
    <Group label="Desktop">
      <Row label="Start with Windows" hint="The floating panel opens by itself after a restart">
        {auto !== null && (
          <Toggle
            on={auto}
            label="Start with Windows"
            onChange={async (on) => {
              await setAutostart(on);
              setAuto(await autostartEnabled());
            }}
          />
        )}
      </Row>
      <Row label="Floating panel" hint="Ctrl+Shift+Space opens it with the brain dump ready. × hides it for 30 minutes.">
        <button type="button" className={ui.btn} onClick={() => void showPanel()}>
          Show
        </button>
      </Row>
    </Group>
  );
}

const ROLLOVER_OPTIONS = [0, 1, 2, 3, 4, 5, 6].map((h) => ({ value: String(h * 60), label: h === 0 ? 'Midnight' : `${h} am` }));

export function SettingsScreen() {
  const v = useVocab();
  const st = useSettings();

  return (
    <>
      <ScreenHeader title={v.titles.settings} backTo="/shop" />
      <Group label="Look">
        <ThemePicker />
        {/* One fixed icon for now; the picker comes back with the final icons. */}
        {APP_ICON_SWITCHING && (
          <>
            <h3 className={s.groupLabel}>App icon</h3>
            <AppIconGroup />
          </>
        )}
      </Group>

      <Group label={"Focus & nudges"}>
        <span className={ui.label}>Nudge style</span>
        <Segmented<NudgeStyle>
          label="Nudge style"
          small
          value={st.nudgeStyle}
          onChange={(nudgeStyle) => updateSettings({ nudgeStyle })}
          options={[
            { value: 'gentle', label: 'Gentle' },
            { value: 'normal', label: 'Normal' },
            { value: 'persistent', label: 'Persistent' },
          ]}
        />
        <p className={ui.faint}>Phone and laptop nudge you at most every 90 min. Gentle = up to 3 a day, Normal 6, Persistent 10.</p>
        {isAndroid() && <NotificationRow />}
        <Row label="Quiet hours" hint="No nudges. Bedtime (23:30) and birthday-eve reminders still ring" wide>
          <span className={s.timePair}>
            <input type="time" className={`${ui.input} ${s.timeInput}`} aria-label="Quiet hours start" value={st.quietHours.start} onChange={(e) => updateSettings({ quietHours: { ...st.quietHours, start: e.target.value } })} />
            <input type="time" className={`${ui.input} ${s.timeInput}`} aria-label="Quiet hours end" value={st.quietHours.end} onChange={(e) => updateSettings({ quietHours: { ...st.quietHours, end: e.target.value } })} />
          </span>
        </Row>
        <Row label="Work hours" hint="For the work-day bar" wide>
          <span className={s.timePair}>
            <input type="time" className={`${ui.input} ${s.timeInput}`} aria-label="Work hours start" value={st.workHours.start} onChange={(e) => updateSettings({ workHours: { ...st.workHours, start: e.target.value } })} />
            <input type="time" className={`${ui.input} ${s.timeInput}`} aria-label="Work hours end" value={st.workHours.end} onChange={(e) => updateSettings({ workHours: { ...st.workHours, end: e.target.value } })} />
          </span>
        </Row>
        <Row label="Focus timer" hint="Minutes">
          <NumberField value={st.focusMin} label="Focus timer minutes" onChange={(focusMin) => updateSettings({ focusMin })} />
        </Row>
        <Row label="Break reminder" hint="After this many minutes of focus">
          <NumberField value={st.breakMin} label="Break reminder minutes" onChange={(breakMin) => updateSettings({ breakMin })} />
        </Row>
        <Row label="Reduce motion & sparkle">
          <Toggle on={st.reduceMotion} label="Reduce motion" onChange={(reduceMotion) => updateSettings({ reduceMotion })} />
        </Row>
        <Row label="Cute moments" hint="Now and then, the couple plays on Today for a few seconds">
          <Toggle on={st.cuteMoments} label="Cute moments" onChange={(cuteMoments) => updateSettings({ cuteMoments })} />
        </Row>
        <Row label="Sounds">
          <Toggle on={st.sounds} label="Sounds" onChange={(sounds) => updateSettings({ sounds })} />
        </Row>
      </Group>

      <Group label={`Daily ${v.habits.toLowerCase()}`}>
        <Row label="Steps target" hint={isAndroid() ? 'Read from Samsung Health; you can still type a number on Today' : 'Typed on Today here; the phone app reads Samsung Health'}>
          <NumberField value={st.targets.steps} label="Steps target" onChange={(steps) => updateSettings({ targets: { ...st.targets, steps } })} />
        </Row>
        <Row label="Reading" hint="Pages minimum; extra pages still earn">
          <NumberField value={st.targets.pages} label="Pages target" onChange={(pages) => updateSettings({ targets: { ...st.targets, pages } })} />
        </Row>
        {isAndroid() && <HealthRows />}
        <Row label="Push-ups · Plank" hint="Daily set · 1 min">
          <span />
        </Row>
        <Row label={`${v.stat.streak} rule`} hint={v.ruleLine}>
          <span />
        </Row>
        <span className={ui.label}>Day rolls over at</span>
        <Segmented label="Day starts at" fill={false} small value={String(st.rolloverMin)} onChange={(x) => updateSettings({ rolloverMin: Number(x) })} options={ROLLOVER_OPTIONS} />
        <p className={ui.faint}>Late nights before this time count as the previous day.</p>
      </Group>

      <Group label={"People & time"}>
        <Row label="Partner’s name" hint="Used for notes, special days and reminders">
          <input
            className={`${ui.input} ${s.nameInput}`}
            aria-label="Partner’s name"
            defaultValue={st.partnerName}
            key={st.partnerName}
            maxLength={40}
            onBlur={(e) => {
              const name = partnerName(e.target.value);
              if (name !== st.partnerName) void updateSettings({ partnerName: name });
            }}
          />
        </Row>
        <Row label="Special days" hint="Birthdays, anniversaries, date days and movie nights">
          <Link className={ui.btn} to="/special">
            Open
          </Link>
        </Row>
        <Row label={`${partnerName(st.partnerName)} notes`} hint="Likes, loves, enjoys, gift ideas">
          <Link className={ui.btn} to="/partner">
            Open
          </Link>
        </Row>
        <Row label={v.time.title} hint="Focus time per task, by day and week, and estimate vs actual">
          <Link className={ui.btn} to="/time">
            Open
          </Link>
        </Row>
        <Row label="Quick note" hint={isAndroid() ? 'Also on your home screen, side button and lock screen' : 'One line, straight into tasks or notes'}>
          <Link className={ui.btn} to="/quick-note">
            Open
          </Link>
        </Row>
      </Group>

      <AccountGroup />

      {isDesktop() && <DesktopGroup />}

      <Group label={"Testing"}>
        <p className={ui.faint}>For trying the app out. Sample days go through the same rules as real ones.</p>
        <div className={ui.stack}>
          <button
            type="button"
            className={ui.btn}
            onClick={async () => {
              const ok = await addSampleHistory();
              alert(ok ? 'Added 6 sample full days. Tick 3 today to reach a 7-day streak.' : 'Only works before you have any past days.');
            }}
          >
            Add 6 sample days
          </button>
          <button
            type="button"
            className={`${ui.btn} ${ui.ghost}`}
            onClick={async () => {
              if (!confirm('Delete all data on this device?')) return;
              await resetLocalData();
              location.reload();
            }}
          >
            Reset local data
          </button>
        </div>
      </Group>

      <p className={s.footer}>
        Personal, non-commercial project. Not affiliated with or endorsed by any game publisher. Theme styles are inspired by, not taken from, the games they reference.
      </p>
    </>
  );
}
