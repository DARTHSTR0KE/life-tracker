// "Time to get there", set by hand (docs/FEATURE-ROUND-4.md § 18).
import { Ask, Chips } from '../../components/rows';

const OPTIONS = [0, 15, 30, 45, 60];
const word = (min: number) => (min === 0 ? 'None' : min === 60 ? '1 hour' : min % 60 || min < 60 ? `${min} min` : `${min / 60} hours`);

/** `value`: minutes; one from before that is none of these stays to be seen. */
export function TravelChips({ value, onChange, ask = 'Time to get there' }: { value: number | null; onChange: (min: number | null) => void; ask?: string }) {
  const is = value ?? 0;
  const all = OPTIONS.includes(is) ? OPTIONS : [...OPTIONS, is].sort((a, b) => a - b);
  return (
    <>
      <Ask>{ask}</Ask>
      <Chips label="Time to get there" value={is} options={all.map((m) => ({ value: m, label: word(m) }))} onChange={(m) => onChange(m || null)} />
    </>
  );
}
