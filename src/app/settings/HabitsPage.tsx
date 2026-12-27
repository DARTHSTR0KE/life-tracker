import { PartBoundary } from '../../components/ErrorBoundary';
import { today, updateSettings } from '../../data/base';
import { useSettings, useStreakInfo, useTargets, useTodayKey } from '../../data/hooks';
import { isAndroid } from '../../platform/native';
import { useVocab } from '../../theme/themeStore';
import { Group, More, NumberRow, Say, SwitchRow, TurnRow, ValueRow } from './parts';
import { SleepRow } from './SleepRow';
import { StepsCard } from './StepsCard';

export const days = (n: number) => (n === 1 ? 'day' : 'days');
export const plank = (s: number) => (s % 60 === 0 ? `${s / 60} min` : `${s} s`);
const REST = [{ value: null as number | null, label: 'None' }, ...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((label, i) => ({ value: ((i + 1) % 7) as number | null, label }))];

/** The four habits: how much of each, a rest day, and what happens after a break. */
export function HabitsPage() {
  const st = useSettings();
  const day = useTodayKey();
  const { streak } = useStreakInfo(day);
  const small = useTargets(day).extraFrom !== undefined;
  const v = useVocab();
  return (
    <Group label="Every day">
      {small && <Say quiet>After a few days off, half is enough today.</Say>}
      <NumberRow label="Steps" hint={isAndroid() ? 'From your watch' : 'Your phone sends them here'} value={st.targets.steps} step={500} min={500} onChange={(steps) => updateSettings({ targets: { ...st.targets, steps } })} />
      <NumberRow label="Push-ups" value={st.pushupsADay} step={5} max={1000} onChange={(pushupsADay) => updateSettings({ pushupsADay })} />
      <NumberRow label="Plank" value={st.plankS} step={15} min={15} max={600} text={plank} onChange={(plankS) => updateSettings({ plankS })} />
      <NumberRow label="Read" value={st.targets.pages} max={1000} text={(n) => `${n} ${n === 1 ? 'page' : 'pages'}`} onChange={(pages) => updateSettings({ targets: { ...st.targets, pages } })} />
      <TurnRow label="Rest day" hint="Nothing counts against you" value={st.restDay?.day ?? null} options={REST} onChange={async (d) => updateSettings({ restDay: d === null ? null : { day: d, from: await today() } })} />
      <SwitchRow label="Start small again" hint="After three days off, half of each" on={st.smallAgain !== null} onChange={async (on) => updateSettings({ smallAgain: on ? await today() : null })} />
      <More>
        <ValueRow label="Streak" hint={v.ruleLine} value={`${streak} ${days(streak)}`} />
        <Say quiet>Extra pages still earn.</Say>
        {isAndroid() && (
          <PartBoundary label="Steps from your phone">
            <StepsCard />
            <SleepRow />
          </PartBoundary>
        )}
      </More>
    </Group>
  );
}
