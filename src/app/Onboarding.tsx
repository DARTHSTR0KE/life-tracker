import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Character } from '../components/Character';
import { ThemePicker } from '../components/ThemeToggle';
import ui from '../components/ui.module.css';
import { CAST } from '../characters/cast';
import { updateSettings } from '../data/base';
import { db } from '../data/db';
import { useSettings } from '../data/hooks';
import { isAndroid } from '../platform/appIcon';
import { requestHealthAccess } from '../platform/health';
import { requestNotificationPermission } from '../platform/notifications';
import { useThemeStore, useVocab } from '../theme/themeStore';
import s from './onboarding.module.css';
import { useOnboarding } from './onboardingState';

/**
 * First run (Phase 7): three short screens (theme, habits, permissions), each skippable. Shown
 * once per device, and never to someone who already has data here (an update, or sync on sign-in).
 * The Android first-run permission pop-ups wait until this is out of the way (onboardingState.ts).
 */
export function Onboarding() {
  const finished = useOnboarding((st) => st.done);
  const finish = useOnboarding((st) => st.finish);
  const skip = useOnboarding((st) => st.skipBecauseOfData);
  const hasData = useLiveQuery(async () => (await db.ledger.count()) > 0 || (await db.tasks.count()) > 0 || (await db.books.count()) > 0, []);
  useEffect(() => {
    if (!finished && hasData) skip();
  }, [finished, hasData, skip]);
  if (finished || hasData !== false) return null;
  return <Steps onDone={finish} />;
}

function Steps({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const theme = useThemeStore((st) => st.theme);
  const v = useVocab();
  const settings = useSettings();
  const [steps, setSteps] = useState(String(settings.targets.steps));
  const [pages, setPages] = useState(String(settings.targets.pages));
  const [notify, setNotify] = useState<string | null>(null);
  const [health, setHealth] = useState<string | null>(null);
  const android = isAndroid();
  const next = () => (step < 2 ? setStep(step + 1) : onDone());

  return (
    <div className={s.wrap} role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className={s.top}>
        <span className={s.dots} aria-label={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={i === step ? `${s.dot} ${s.dotOn}` : s.dot} />
          ))}
        </span>
        <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={onDone}>
          Skip
        </button>
      </div>

      {step === 0 && (
        <section className={s.body}>
          <Character id={CAST[theme].companion} pose="wave" size={150} />
          <h1 id="ob-title" className={s.title}>
            Pick your look
          </h1>
          <p className={ui.muted}>Four themes, each with its own character and words. You can change it any time in Settings.</p>
          <ThemePicker />
        </section>
      )}

      {step === 1 && (
        <section className={s.body}>
          <h1 id="ob-title" className={s.title}>
            {v.ringsTitle}
          </h1>
          <p className={ui.muted}>Four small habits a day: steps, push-ups, a plank and a few pages. Three keeps the streak going. Set targets that feel easy.</p>
          <label className={s.field}>
            <span className={ui.label}>Steps a day</span>
            <input className={ui.input} inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className={s.field}>
            <span className={ui.label}>Pages a day</span>
            <input className={ui.input} inputMode="numeric" value={pages} onChange={(e) => setPages(e.target.value.replace(/\D/g, ''))} />
          </label>
        </section>
      )}

      {step === 2 && (
        <section className={s.body}>
          <h1 id="ob-title" className={s.title}>
            Reminders and steps
          </h1>
          {android ? (
            <>
              <p className={ui.muted}>Gentle reminders for habits and special days (quiet hours stay quiet), and your steps from Health Connect. Both are optional.</p>
              <button type="button" className={`${ui.btn} ${ui.big}`} onClick={async () => setNotify(await requestNotificationPermission())} disabled={notify === 'granted'}>
                {notify === 'granted' ? 'Reminders on ✓' : 'Allow reminders'}
              </button>
              {notify === 'denied' && <p className={ui.faint}>No problem. You can allow them later in Android settings.</p>}
              <button
                type="button"
                className={`${ui.btn} ${ui.big}`}
                onClick={async () => setHealth((await requestHealthAccess()).kind)}
                disabled={health === 'granted'}
              >
                {health === 'granted' ? 'Steps connected ✓' : 'Connect Health Connect'}
              </button>
              {health && health !== 'granted' && <p className={ui.faint}>Steps can be typed in by hand instead. Settings → Daily habits has this again.</p>}
            </>
          ) : (
            <p className={ui.muted}>On the phone, this is where you allow reminders and connect your steps. Here, steps are typed in, and everything else works as is.</p>
          )}
        </section>
      )}

      <button
        type="button"
        className={`${ui.btn} ${ui.primary} ${ui.big} ${ui.block}`}
        onClick={async () => {
          if (step === 1) {
            const st = Math.max(1000, Math.min(50_000, Number(steps) || settings.targets.steps));
            const pg = Math.max(1, Math.min(200, Number(pages) || settings.targets.pages));
            await updateSettings({ targets: { steps: st, pages: pg } });
          }
          next();
        }}
      >
        {step < 2 ? 'Next' : 'Start'}
      </button>
    </div>
  );
}
