import { useState } from 'react';
import { useTodayKey } from '../data/hooks';
import { stepsRange } from '../rules/health';
import { openHealthConnectSettings } from '../platform/health';
import { useStepsCheck } from '../platform/stepsCheck';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import s from './noSteps.module.css';

/** True when the last read today found no step records at all (not the same as 0 steps). */
export function useNoStepRecords(): boolean {
  const check = useStepsCheck();
  const day = useTodayKey();
  if (!check.noRecords || !check.range) return false;
  return new Date(check.range.start).getTime() === stepsRange(day, Date.now()).start.getTime();
}

export const NO_STEPS_TITLE = "Samsung Health isn't sharing steps yet";

/** The card on Today and in Settings, with the steps to turn sharing on. Typing steps still works. */
export function NoStepsNotice() {
  const show = useNoStepRecords();
  const [open, setOpen] = useState(false);
  if (!show) return null;
  return (
    <div className={s.card} role="status">
      <p className={s.title}>{NO_STEPS_TITLE}</p>
      <p className={ui.faint}>Health Connect has no step records for today. You can still type your steps.</p>
      <button type="button" className={ui.btn} onClick={() => setOpen(true)}>
        How to turn it on
      </button>
      <Sheet open={open} title="Share steps from Samsung Health" onClose={() => setOpen(false)}>
        <ol className={s.steps}>
          <li>
            Open <b>Samsung Health</b> &gt; <b>Settings</b> &gt; <b>Health Connect</b>, and allow it to <b>write Steps</b>.
          </li>
          <li>
            In <b>Samsung Health</b> &gt; <b>Settings</b> &gt; consents, turn on <b>“Consent to the processing of health and wellness data”</b>.
          </li>
          <li>Come back here. Steps show up within a few minutes.</li>
        </ol>
        <button type="button" className={ui.btn} onClick={() => void openHealthConnectSettings()}>
          Open Health Connect
        </button>
      </Sheet>
    </div>
  );
}
