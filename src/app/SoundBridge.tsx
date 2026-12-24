import { useEffect, useRef } from 'react';
import { useSettings } from '../data/hooks';
import { playSound, soundFor } from '../platform/sounds';
import { useFeedback } from './feedback';

/** Plays a soft tone for points and unlocks when Settings → Sounds is on. */
export function SoundBridge() {
  const settings = useSettings();
  const toast = useFeedback((s) => s.toast);
  const unlocks = useFeedback((s) => s.unlockQueue.length);
  const prev = useRef({ toastId: toast?.id ?? null, unlocks });
  useEffect(() => {
    const next = { toastId: toast?.id ?? null, xp: toast?.xp ?? 0, pts: toast?.pts ?? 0, unlocks };
    const sound = soundFor(prev.current, next);
    prev.current = { toastId: next.toastId, unlocks };
    if (sound) playSound(sound, settings.sounds);
  }, [toast, unlocks, settings.sounds]);
  return null;
}
