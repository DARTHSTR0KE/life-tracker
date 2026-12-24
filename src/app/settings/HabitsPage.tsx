import { PartBoundary } from '../../components/ErrorBoundary';
import { updateSettings } from '../../data/base';
import { useSettings, useStreakInfo, useTodayKey } from '../../data/hooks';
import { isAndroid } from '../../platform/native';
import { useVocab } from '../../theme/themeStore';
import { NumberValue, Row } from './parts';
import { SleepRow } from './SleepRow';
import { StepsCard } from './StepsCard';
import css from './settings.module.css';

export const days = (n: number) => (n === 1 ? 'day' : 'days');
/** Targets, and whether the steps come in by themselves. */
export function HabitsPage() {
  const st = useSettings();
  const { streak } = useStreakInfo(useTodayKey());
  return (
    <>
      <Row label="Steps" hint={isAndroid() ? undefined : 'Your phone sends them here'}>
        <NumberValue value={st.targets.steps} label="Steps target" onChange={(steps) => updateSettings({ targets: { ...st.targets, steps } })} />
      </Row>
      <Row label="Push-ups a day">
        <NumberValue value={st.pushupsADay} label="Push-ups a day" max={1000} onChange={(pushupsADay) => updateSettings({ pushupsADay })} />
      </Row>
      <Row label="Plank">
        <span className={css.plain}>60 seconds</span>
      </Row>
      <Row label="Read" hint="Extra pages still earn">
        <NumberValue value={st.targets.pages} unit={(n) => (n === 1 ? 'page' : 'pages')} label="Pages target" max={1000} onChange={(pages) => updateSettings({ targets: { ...st.targets, pages } })} />
      </Row>
      {isAndroid() && (
        <PartBoundary label="Steps from your phone">
          <StepsCard />
          <SleepRow />
        </PartBoundary>
      )}
      <Row label="Streak" hint={useVocab().ruleLine}>
        <span className={css.plain}>
          {streak} {days(streak)}
        </span>
      </Row>
    </>
  );
}
