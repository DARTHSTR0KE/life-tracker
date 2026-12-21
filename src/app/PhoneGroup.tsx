import { useEffect, useState, type ReactNode } from 'react';
import ui from '../components/ui.module.css';
import { useHabitDay, useNow, useTodayKey } from '../data/hooks';
import { healthStatus, openHealthConnectSettings, requestHealthAccess, type HealthStatus } from '../platform/health';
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
  if (!iso) return '';
  const min = Math.round((now.getTime() - new Date(iso).getTime()) / 60_000);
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
      return status.background ? `${synced} · every 15 min` : `${synced} · when the app is open`;
    }
  }
}

/** Steps from Samsung Health through Health Connect. */
export function HealthRows() {
  const [status, setStatus] = useState<HealthStatus | null>(null);
  const day = useTodayKey();
  const row = useHabitDay(day);
  const now = useNow(30_000);
  useEffect(() => {
    void healthStatus().then(setStatus);
    const onVisible = () => document.visibilityState === 'visible' && void healthStatus().then(setStatus);
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  return (
    <>
      <Row label="Steps from Samsung Health" hint={healthLine(status, row?.steps_synced_at, now)}>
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
    </>
  );
}

/** Phone notifications: morning line, nudges, bedtime. */
export function NotificationRow() {
  const [perm, setPerm] = useState<NotifyPermission | null>(null);
  useEffect(() => {
    void notificationPermission().then(setPerm);
  }, []);
  const hint =
    perm === 'granted'
      ? 'On · morning 08:30, nudges by style, bedtime 23:30. Quiet hours apply.'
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
