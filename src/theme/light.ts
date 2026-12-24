// Day or night in every picture and card: with the sun over Mumbai, or always the same.
import { useEffect, useState } from 'react';
import { lightAt, lightChange, type Light } from '../rules/sun';
import { useThemeStore } from './themeStore';

/** The light now; changes by itself at sunrise and sunset, also when the app comes back after a while. */
export function useLight(): Light {
  const mode = useThemeStore((s) => s.light);
  const [, again] = useState(0);
  const now = Date.now();
  useEffect(() => {
    if (mode !== 'sun') return;
    const look = () => again((n) => n + 1);
    // A timer sleeps with the phone, so also look when the screen comes back.
    const id = setTimeout(look, Math.min(lightChange(Date.now()) - Date.now() + 1000, 2 ** 31 - 1));
    const shown = () => !document.hidden && look();
    document.addEventListener('visibilitychange', shown);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', shown);
    };
  });
  return lightAt(new Date(now), mode);
}
