import { useEffect } from 'react';
import { healthStatus, requestHealthAccess } from '../platform/health';
import { notificationPermission, requestNotificationPermission } from '../platform/notifications';
import { FIRST_RUN_KEY, useOnboarding } from './onboardingState';

/**
 * First run on Android: asks once for notifications, then for Steps in Health Connect. Waits
 * while onboarding is on screen; onboarding asks for both itself (and marks them asked).
 */
export function useFirstRunPermissions() {
  const onboardingDone = useOnboarding((s) => s.done);
  useEffect(() => {
    if (!onboardingDone) return;
    try {
      if (localStorage.getItem(FIRST_RUN_KEY)) return;
      localStorage.setItem(FIRST_RUN_KEY, '1');
    } catch {
      return;
    }
    void (async () => {
      if ((await notificationPermission()) === 'prompt') await requestNotificationPermission();
      const h = await healthStatus();
      if (h.kind === 'denied') await requestHealthAccess();
    })();
  }, [onboardingDone]);
}
