import { useState } from 'react';
import { Btn, cx, Heading } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { now as clockNow, today } from '../../data/base';
import { applyHealthSteps } from '../../data/habitsRepo';
import { useHabitDay, useNow, useTodayKey } from '../../data/hooks';
import { appName, backgroundState, healthStatus, openHealthConnectSettings, readTodaySteps, readTodayStepsDirect, requestHealthAccess, stepSources, type BackgroundReading, type HealthStatus, type StepSource } from '../../platform/health';
import { useStepsCheck } from '../../platform/stepsCheck';
import { NoStepsNotice, useNoStepRecords } from '../NoStepsNotice';
import { usePhoneState } from './usePhoneState';
import css from './settings.module.css';

function ago(iso: string | null | undefined, now: Date): string {
  const at = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(at)) return '';
  const min = Math.round((now.getTime() - at) / 60_000);
  return min < 1 ? 'just now' : min === 1 ? '1 min ago' : min < 120 ? `${min} min ago` : `${Math.round(min / 60)} h ago`;
}
/** The same, written out. */
export const agoWords = (iso: string | null | undefined, now: Date) => ago(iso, now).replace(/^1 min /, '1 minute ').replace(' min ', ' minutes ').replace(' h ', ' hours ');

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
 * Steps from the phone: is it working, read them now, and, behind "What is wrong?", what the app sees
 * from Health Connect: the permission, the last read, today's raw number (from midnight), a second
 * direct read to compare, the background job's last reading, and any error.
 */
export function StepsCard() {
  const check = useStepsCheck();
  const now = useNow(30_000);
  const day = useTodayKey();
  const row = useHabitDay(day);
  const { health: status, setHealth } = usePhoneState();
  const noRecords = useNoStepRecords();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [direct, setDirect] = useState<{ steps: number | null; noRecords: boolean; error: string | null } | null>(null);
  const [sources, setSources] = useState<{ sources: StepSource[]; error: string | null } | null>(null);
  const [bg, setBg] = useState<BackgroundReading | null>(null);

  const run = async () => {
    setBusy(true);
    try {
      const t = clockNow();
      const st = await healthStatus();
      setHealth(st);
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

  const works = status?.kind === 'granted' && !check.error && !noRecords;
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
    <section className={cx(ui.card, css.steps)} aria-label="Steps from your phone">
      <div className={ui.between}>
        <Heading>Steps from your phone</Heading>
        {status && <span className={works ? css.works : css.needs}>{works ? 'Working' : status.kind === 'denied' ? 'Not allowed yet' : 'Not working yet'}</span>}
      </div>
      <p className={css.stepsLine}>{stepsLine(status, noRecords, check, now)}</p>
      <div className={css.askBtns}>
        {status?.kind === 'denied' ? (
          <Btn size="mid" onClick={async () => setHealth(await requestHealthAccess())}>
            Allow
          </Btn>
        ) : (
          <Btn size="mid" disabled={busy} onClick={() => void run()}>
            {busy ? 'Checking…' : 'Check now'}
          </Btn>
        )}
        <Btn size="mid" ghost aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'What is wrong?'}
        </Btn>
      </div>
      {open && (
        <>
          <NoStepsNotice />
          <p className={ui.faint}>If steps stay still: in Health Connect, let Samsung Health write steps and let this app read them, also in the background.</p>
          <Btn size="mid" ghost onClick={() => void openHealthConnectSettings()}>
            Open Health Connect
          </Btn>
          <dl className={css.details} aria-label="Steps check details">
            {items.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

/** One plain line: how many, and how fresh. */
export function stepsLine(status: HealthStatus | null, noRecords: boolean, check: { raw: number | null; readAt: string | null; error: string | null }, now: Date): string {
  if (!status) return 'Checking…';
  if (status.kind === 'denied') return 'Allow steps, and your watch fills them in by itself.';
  if (status.kind === 'unavailable') return 'Health Connect isn’t ready on this phone. Install or update it, then come back.';
  if (noRecords) return 'Samsung Health isn’t sharing steps yet. You can still type them on Today.';
  if (check.error) return 'The last read didn’t work. It tries again by itself.';
  return check.readAt ? `${(check.raw ?? 0).toLocaleString('en-IN')} today. Read ${agoWords(check.readAt, now)} from Samsung Health.` : 'Not read yet.';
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
