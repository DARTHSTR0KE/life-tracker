// When the sun rises and sets in Mumbai, worked out on the device from the date alone. The app never
// asks where he is. Good to about two minutes.
import { dayKey, dayStart, istClock } from './day';

const [LAT, LNG] = [19.076, 72.8777];
const rad = Math.PI / 180;

/** Minutes after midnight, Indian time. */
export function sunTimes(day: string): { rise: number; set: number } {
  const n = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${day.slice(0, 4)}-01-01T00:00:00Z`)) / 86_400_000) + 1;
  const g = ((2 * Math.PI) / 365) * (n - 0.5);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const half = Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(decl)) - Math.tan(LAT * rad) * Math.tan(decl)) / rad;
  const noon = 720 - 4 * LNG - eq + 330;
  return { rise: Math.round(noon - 4 * half), set: Math.round(noon + 4 * half) };
}

export type Light = 'day' | 'night';
/** "Day and night" in Settings, How it looks. */
export type LightMode = 'sun' | 'day' | 'night';

export function lightAt(now: Date | number, mode: LightMode = 'sun'): Light {
  if (mode !== 'sun') return mode;
  const { rise, set } = sunTimes(dayKey(now, 0));
  const c = istClock(now);
  const m = c.hour * 60 + c.minute;
  return m >= rise && m < set ? 'day' : 'night';
}

/** The next moment (ms) at which it changes. */
export function lightChange(now: Date | number): number {
  const t = Number(now);
  const day = dayKey(t, 0);
  const next = dayKey(dayStart(day, 0).getTime() + 30 * 3_600_000, 0);
  const moments = [day, next].flatMap((d) => {
    const from = dayStart(d, 0).getTime();
    const { rise, set } = sunTimes(d);
    return [from + rise * 60_000, from + set * 60_000];
  });
  return moments.find((x) => x > t)!;
}
