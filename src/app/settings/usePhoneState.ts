import { useCallback, useEffect, useState } from 'react';
import { healthStatus, type HealthStatus } from '../../platform/health';
import { isAndroid } from '../../platform/native';
import { notificationPermission, type NotifyPermission } from '../../platform/notifications';
import { backgroundState } from '../../platform/phone';

/** What Android allows right now. Asked again whenever the app comes back to the front. */
export function usePhoneState() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [notify, setNotify] = useState<NotifyPermission | null>(null);
  const [background, setBackground] = useState<{ free: boolean; blocked: boolean } | null>(null);
  const check = useCallback(() => {
    if (!isAndroid()) return;
    void healthStatus().then(setHealth);
    void notificationPermission().then(setNotify);
    void backgroundState().then(setBackground);
  }, []);
  useEffect(() => {
    check();
    const seen = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [check]);
  return { health, setHealth, notify, setNotify, background };
}
