import { useEffect, useState, type ReactNode } from 'react';
import ui from '../components/ui.module.css';
import { useHabitDay, useNow, useTodayKey } from '../data/hooks';
import { applyHealthSteps } from '../data/habitsRepo';
import { now as clockNow, today } from '../data/base';
import {
  backgroundState,
  healthStatus,
  openHealthConnectSettings,
  readTodaySteps,
  readTodayStepsDirect,
  stepSources,
  appName,
  type StepSource,
  requestHealthAccess,
  type BackgroundReading,
  type HealthStatus,
} from '../platform/health';
import { useStepsCheck } from '../platform/stepsCheck';
import { NO_STEPS_TITLE, NoStepsNotice, useNoStepRecords } from './NoStepsNotice';
import { notificationPermission, requestNotificationPermission, type NotifyPermission } from '../platform/notifications';
import s from './screens.module.css';

/**
 * Settings rows for the Android app (Phase 4): Health Connect steps and notifications.
 * Shown only in the phone app; the browser and Windows app don't render this.
 */

function Row({ label, hint, children }: { label: string; hint?: string; children?: ReactNode }) {
  return (
    <div className={s.settingRow}>
      <div className={s.grow}>
        <div>{label}</div>
        {hint && <div className={ui.faint}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function ago(iso: string | null | undefined, now: Date): string {
  const at = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(at)) return '';
  const min = Math.round((now.getTime() - at) / 60_000);
  return min < 1 ? 'just now' : min === 1 ? '1 min ago' : min < 120 ? `${min} min ago` : `${Math.round(min / 60)} h ago`;
}

export function healthLine(status: HealthStatus | null, syncedAt: string | null | undefined, now: Date): string {
  if (!status) return 'Checking…';
  switch (status.kind) {
    case 'unsupported':
      return 'Phone app only';
    case 'unavailable':
      return 'Health Connect isn’t on this phone yet. Install or update it, then come back.';
    case 'denied':
      return 'Not connected. Allow Steps so the watch fills this in.';
    case 'granted': {
      const synced = syncedAt ? `Synced ${ago(syncedAt, now)}` : 'Connected';
      return status.background ? `${synced}, every 15 min` : `${synced}, when the app is open`;
    }
  }
}

/** Steps from Samsung Health through Health Connect. */
export function HealthRows() {
  const [status, setStatus] = useState<HealthStatus | null>(null);
  const day = useTodayKey();
  const row = useHabitDay(day);
  const now = useNow(30_000);
  const noRecords = useNoStepRecords();
  useEffect(() => {
    void healthStatus().then(setStatus);
    const onVisible = () => document.visibilityState === 'visible' && void healthStatus().then(setStatus);
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  return (
    <>
      <Row label="Steps from Samsung Health" hint={noRecords ? `${NO_STEPS_TITLE}, no step records today` : healthLine(status, row?.steps_synced_at, now)}>
        {status?.kind === 'denied' && (
          <button type="button" className={ui.btn} onClick={async () => setStatus(await requestHealthAccess())}>
            Allow
          </button>
        )}
      </Row>
      <Row label="Health Connect settings" hint="Turn on Samsung Health → Health Connect sync there, and allow background reads">
        <button type="button" className={ui.btn} onClick={() => void openHealthConnectSettings()}>
          Open
        </button>
      </Row>
      <NoStepsNotice />
      <StepsCheckRow status={status} onStatus={setStatus} />
    </>
  );
}

const TIME = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

/** A moment in words, or null if it isn't one: formatting an invalid date throws and takes the screen with it. */
function moment(v: string | number | null | undefined): { iso: string; text: string } | null {
  const d = new Date(v ?? NaN);
  return Number.isNaN(d.getTime()) ? null : { iso: d.toISOString(), text: TIME.format(d) };
}

export function when(v: string | number | null | undefined, now: Date): string {
  const m = moment(v);
  return m ? `${m.text} (${ago(m.iso, now)})` : 'Never';
}

export function rangeLine(range: { start: string; end: string } | null): string {
  const a = moment(range?.start);
  const b = moment(range?.end);
  return a && b ? `${a.text} → ${b.text}` : '—';
}

function permissionLine(status: HealthStatus | null): string {
  if (!status) return 'Checking…';
  switch (status.kind) {
    case 'granted':
      return status.background ? 'Steps allowed, background reads allowed' : 'Steps allowed, background reads not allowed';
    case 'denied':
      return 'Steps not allowed';
    case 'unavailable':
      return `Health Connect not available${status.reason ? ` (${status.reason})` : ''}`;
    case 'unsupported':
      return 'Phone app only';
  }
}

/**
 * Steps check: what the app sees from Health Connect, to find out why steps don't update.
 * Shows the permission, the last read, the raw number for today (from midnight), a second
 * direct read to compare, the background job's last reading, and any error.
 */
export function StepsCheckRow({ status, onStatus }: { status: HealthStatus | null; onStatus: (s: HealthStatus) => void }) {
  const check = useStepsCheck();
  const now = useNow(30_000);
  const day = useTodayKey();
  const row = useHabitDay(day);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [direct, setDirect] = useState<{ steps: number | null; noRecords: boolean; error: string | null } | null>(null);
  const [sources, setSources] = useState<{ sources: StepSource[]; error: string | null } | null>(null);
  const [bg, setBg] = useState<BackgroundReading | null>(null);

  const run = async () => {
    setBusy(true);
    setOpen(true);
    try {
      const t = clockNow();
      const st = await healthStatus();
      onStatus(st);
      const d = await today();
      const reading = st.kind === 'granted' ? await readTodaySteps(d, t) : null;
      check.record(t, st.kind, reading);
      setDirect(st.kind === 'granted' ? await readTodayStepsDirect(d, t) : null);
      setSources(st.kind === 'granted' ? await stepSources(d, t) : null);
      setBg(await backgroundState());
      if (reading?.steps != null) await applyHealthSteps(reading.steps, t);
    } finally {
      setBusy(false);
    }
  };

  const items: [string, string][] = [
    ['Permission', permissionLine(status)],
    ['Last read', when(check.readAt, now)],
    ['Last try', when(check.attemptAt, now)],
    ['Health Connect today (from 00:00)', check.noRecords ? 'No step records' : check.raw === null ? '—' : check.raw.toLocaleString('en-IN')],
    ['Apps that wrote steps today', sourcesLine(sources)],
    ['Newest step record ended', newestLine(sources, now)],
    ['Range read', rangeLine(check.range)],
    ['Direct read (same range)', direct ? (direct.noRecords ? 'No step records' : direct.steps === null ? `Failed: ${direct.error ?? 'no value'}` : direct.steps.toLocaleString('en-IN')) : 'Tap Check now'],
    ['Background job', bg ? (bg.readAt ? `${bg.noRecords ? 'No step records' : (bg.steps ?? 0).toLocaleString('en-IN')} at ${when(bg.readAt, now)}` : 'Has not run yet') : 'Tap Check now'],
    ['Background error', bg?.error ? `${bg.error}${bg.errorAt ? `, ${when(bg.errorAt, now)}` : ''}` : 'None'],
    ['In the app today', row ? `${row.steps.toLocaleString('en-IN')} (${row.steps_source === 'manual' ? 'typed' : 'from Health Connect'})` : '—'],
    ['Error', check.error ?? 'None'],
  ];

  return (
    <div className={s.checkBlock}>
      <Row label="Steps check" hint={check.error ? `Last try: ${check.error}` : check.readAt ? `Read ${ago(check.readAt, now)}, ${(check.raw ?? 0).toLocaleString('en-IN')} steps` : 'Not read yet'}>
        <button type="button" className={ui.btn} disabled={busy} onClick={() => void run()}>
          {busy ? 'Checking…' : 'Check now'}
        </button>
        <button type="button" className={ui.btn} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'Details'}
        </button>
      </Row>
      {open && (
        <dl className={s.checkList} aria-label="Steps check details">
          {items.map(([k, v]) => (
            <div key={k} className={s.checkItem}>
              <dt className={ui.faint}>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function sourcesLine(r: { sources: StepSource[]; error: string | null } | null): string {
  if (!r) return 'Tap Check now';
  if (r.error) return `Failed: ${r.error}`;
  if (r.sources.length === 0) return 'None today';
  return r.sources.map((x) => `${appName(x.app)} (${x.records} record${x.records === 1 ? '' : 's'})`).join(', ');
}

function newestLine(r: { sources: StepSource[]; error: string | null } | null, now: Date): string {
  if (!r || r.error) return '—';
  if (r.sources.length === 0) return 'No records today';
  return when(Math.max(...r.sources.map((x) => x.lastEnd)), now);
}

/** Phone notifications: morning line, nudges, bedtime. */
export function NotificationRow() {
  const [perm, setPerm] = useState<NotifyPermission | null>(null);
  useEffect(() => {
    void notificationPermission().then(setPerm);
  }, []);
  const hint =
    perm === 'granted'
      ? 'On, morning 08:30, nudges by style, bedtime 23:30. Quiet hours apply.'
      : perm === 'denied'
        ? 'Off. Turn them on in Android settings > Apps > Life Tracker > Notifications.'
        : 'Off for now';
  return (
    <Row label="Phone notifications" hint={hint}>
      {perm === 'prompt' && (
        <button type="button" className={ui.btn} onClick={async () => setPerm(await requestNotificationPermission())}>
          Turn on
        </button>
      )}
    </Row>
  );
}
