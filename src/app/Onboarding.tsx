import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Person } from '../characters/Person';
import { ThemePicker } from '../components/ThemePicker';
import ui from '../components/ui.module.css';
import { updateSettings } from '../data/base';
import { db } from '../data/db';
import { useSettings } from '../data/hooks';
import { syncNow, useSync } from '../data/sync/syncStore';
import { isAndroid } from '../platform/appIcon';
import { requestHealthAccess } from '../platform/health';
import { requestNotificationPermission } from '../platform/notifications';
import { AccountSheet } from './AccountSheet';
import s from './onboarding.module.css';
import { useOnboarding } from './onboardingState';

/**
 * First run (Phase 7): three short screens (theme, habits, permissions), each skippable. Shown
 * once per device, and never to someone who already has data here (an update, or sync on sign-in).
 * The first screen also offers signing in: then your saved settings come down and the rest is skipped.
 * The Android first-run permission pop-ups wait until this is out of the way (onboardingState.ts).
 */
export function Onboarding() {
  const finished = useOnboarding((st) => st.done);
  const finish = useOnboarding((st) => st.finish);
  const skip = useOnboarding((st) => st.skipBecauseOfData);
  const hasData = useLiveQuery(async () => (await Promise.all([db.ledger.count(), db.tasks.count(), db.books.count()])).some((n) => n > 0), []);
  useEffect(() => {
    if (!finished && hasData) skip();
  }, [finished, hasData, skip]);
  const signedIn = useSync((st) => !!st.email);
  if (finished || hasData !== false) return null;
  return signedIn ? <ComingDown onDone={skip} /> : <Steps onDone={finish} />;
}

/** Just signed in: wait for the first sync instead of asking what your account already knows. */
function ComingDown({ onDone }: { onDone: () => void }) {
  const status = useSync((st) => st.status);
  useEffect(() => {
    if (status === 'synced') onDone();
  }, [status, onDone]);
  const stuck = status === 'offline' || status === 'error';
  return (
    <div className={s.wrap} role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <section className={s.body}>
        <Person pose="wave" mood="happy" height={190} />
        <h1 id="ob-title" className={s.title}>
          Welcome back
        </h1>
        <p className={ui.muted} role="status">
          {stuck ? 'You are signed in, but your things can’t come down right now. They will as soon as there is internet.' : 'Getting your things…'}
        </p>
      </section>
      {stuck && (
        <>
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`} onClick={() => void syncNow()}>
            Try again
          </button>
          <button type="button" className={`${ui.btn} ${ui.ghost} ${ui.lg} ${ui.block}`} onClick={onDone}>
            Open the app
          </button>
        </>
      )}
    </div>
  );
}

function Steps({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const settings = useSettings();
  const [steps, setSteps] = useState(String(settings.targets.steps));
  const [pages, setPages] = useState(String(settings.targets.pages));
  const [notify, setNotify] = useState<string | null>(null);
  const [health, setHealth] = useState<string | null>(null);
  const android = isAndroid();
  const canSignIn = useSync((st) => st.status !== 'off');
  const [signingIn, setSigningIn] = useState(false);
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
          <Person pose="wave" mood="happy" height={190} />
          <h1 id="ob-title" className={s.title}>
            Pick your look
          </h1>
          <p className={ui.muted}>Three worlds, each with its own Ro. You can change it any time in Settings.</p>
          <ThemePicker />
        </section>
      )}

      {step === 1 && (
        <section className={s.body}>
          <h1 id="ob-title" className={s.title}>
            Every day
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
              <button type="button" className={`${ui.btn} ${ui.lg}`} onClick={async () => setNotify(await requestNotificationPermission())} disabled={notify === 'granted'}>
                {notify === 'granted' ? 'Reminders are on' : 'Allow reminders'}
              </button>
              {notify === 'denied' && <p className={ui.faint}>No problem. You can allow them later in Android settings.</p>}
              <button
                type="button"
                className={`${ui.btn} ${ui.lg}`}
                onClick={async () => setHealth((await requestHealthAccess()).kind)}
                disabled={health === 'granted'}
              >
                {health === 'granted' ? 'Steps connected' : 'Connect Health Connect'}
              </button>
              {health && health !== 'granted' && <p className={ui.faint}>Steps can be typed in by hand instead. Settings, Daily habits has this again.</p>}
            </>
          ) : (
            <p className={ui.muted}>On the phone, this is where you allow reminders and connect your steps. Here, steps are typed in, and everything else works as is.</p>
          )}
        </section>
      )}

      <button
        type="button"
        className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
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
      {step === 0 && canSignIn && (
        <button type="button" className={`${ui.btn} ${ui.ghost} ${ui.lg} ${ui.block}`} onClick={() => setSigningIn(true)}>
          I already have an account, sign in
        </button>
      )}
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </div>
  );
}
