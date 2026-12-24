import { useState } from 'react';
import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { requestSleepAccess } from '../../platform/health';
import { readSleep } from '../useSleep';
import { SwitchRow } from './parts';

/** When he fell asleep, from his watch through Health Connect. Only asked for here; "Goodnight" is enough without it. */
export function SleepRow() {
  const { sleepFromWatch } = useSettings();
  const [denied, setDenied] = useState(false);
  const change = async (on: boolean) => {
    const allowed = on && (await requestSleepAccess());
    setDenied(on && !allowed);
    await updateSettings({ sleepFromWatch: allowed });
    if (allowed) await readSleep();
  };
  const hint = denied ? 'Android didn’t allow it. You can allow Sleep for Life Tracker in Health Connect.' : 'Reads only when you fell asleep. Without it, Goodnight is enough.';
  return <SwitchRow label="Sleep from my watch" hint={hint} on={sleepFromWatch} onChange={(on) => void change(on)} />;
}
