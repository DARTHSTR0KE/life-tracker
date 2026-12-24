import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { Btn, TextLink } from '../components/kit';
import { CardPage } from '../components/Page';
import { Option, Options } from '../components/rows';
import { updateSettings } from '../data/base';
import { db } from '../data/db';
import { useSettings } from '../data/hooks';
import { saveMyDay } from '../data/myDayRepo';
import { syncNow, useSync } from '../data/sync/syncStore';
import { chooseTheme } from '../data/theme';
import { requestHealthAccess } from '../platform/health';
import { isAndroid } from '../platform/native';
import { requestNotificationPermission } from '../platform/notifications';
import { MY_DAY } from '../rules/myDay';
import { worldArt } from '../scenes/pictures';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { THEMES, vocabulary, type ThemeId } from '../theme/vocabulary';
import { useCalendarAccess } from './settings/CalendarPage';
import { plank } from './settings/HabitsPage';
import { HoursCard } from './settings/MyDayPage';
import { NumberRow, SwitchRow } from './settings/parts';
import { usePhoneState } from './settings/usePhoneState';
import { SignIn } from './SignIn';
import { useOnboarding } from './onboardingState';
import css from './onboarding.module.css';

/**
 * The first day [12] to [17]: keep it safe, which world, when is your day, what every day, what may
 * I use, and the mentor. Nothing has to be answered. Shown once per device, and never to someone
 * who already has data here (an update, or sync on sign-in): then what he saved comes down instead.
 * The Android pop-ups of the first run wait until this is out of the way (onboardingState.ts).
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
  if (finished || hasData) return null;
  // Not known yet: nothing of the app shows for a moment.
  if (hasData === undefined) return <div className={css.wait} />;
  return signedIn ? <ComingDown onDone={skip} /> : <FirstDay onDone={finish} />;
}

/** Just signed in: wait for the first sync instead of asking what the account already knows. */
function ComingDown({ onDone }: { onDone: () => void }) {
  const status = useSync((st) => st.status);
  useEffect(() => {
    if (status === 'synced') onDone();
  }, [status, onDone]);
  const stuck = status === 'offline' || status === 'error';
  return (
    <CardPage alone picture="rest" say="Welcome back" sub={<span role="status">{stuck ? 'You are signed in, but your things can’t come down right now. They will as soon as there is internet.' : 'Getting your things…'}</span>}>
      {stuck && (
        <>
          <Btn block size="lg" className={css.next} onClick={() => void syncNow()}>
            Try again
          </Btn>
          <div className={css.links}>
            <TextLink onClick={onDone}>Open the app</TextLink>
          </div>
        </>
      )}
    </CardPage>
  );
}

const PAGES = ['safe', 'world', 'hours', 'habits', 'use', 'mentor'] as const;

function FirstDay({ onDone }: { onDone: () => void }) {
  const canSignIn = useSync((st) => st.status !== 'off');
  const pages = PAGES.filter((p) => p !== 'safe' || canSignIn);
  const [at, setAt] = useState(0);
  const next = () => (at < pages.length - 1 ? setAt(at + 1) : onDone());
  // The first two can't go back to anything he would want to change.
  const back = at > 1 ? () => setAt(at - 1) : undefined;
  const Page = { safe: Safe, world: World, hours: Hours, habits: Habits, use: Use, mentor: Mentor }[pages[at]];
  return <Page key={pages[at]} next={next} back={back} />;
}
interface Props {
  next: () => void;
  back?: () => void;
}

/** [12] */
const Safe = ({ next }: Props) => (
  <CardPage alone picture="rest" say="Keep it safe" sub="Sign in once. Then your phone, laptop and watch all show the same day.">
    <SignIn
      onDone={() => {}}
      more={
        <TextLink quiet onClick={next}>
          Not now
        </TextLink>
      }
    />
  </CardPage>
);

const GROUND: Record<ThemeId, string> = { vice: '#ffd3bd', skyline: '#ffdf8a', firstlight: '#d8e6d4' };
/** [13] The world changes behind the card as soon as he taps one. */
function World({ next, back }: Props) {
  const theme = useThemeStore((s) => s.theme);
  return (
    <CardPage alone picture="walk" back={back} say="Which world feels like you?" sub="You can change it any day.">
      <Options>
        {THEMES.map((t) => (
          <Option
            key={t}
            on={theme === t}
            small={vocabulary[t].themeSays}
            start={<img src={worldArt('head', t, '-ro')} alt="" className={css.face} style={{ background: GROUND[t] }} />}
            end={
              theme === t && (
                <span className={css.chosen}>
                  <Icon name="tick" size={14} />
                </span>
              )
            }
            onClick={() => void chooseTheme(t)}
          >
            <span className={css.world} data-preview={t} style={{ color: 'var(--ink)' }}>
              {vocabulary[t].themeName}
            </span>
          </Option>
        ))}
      </Options>
      <Btn block size="lg" className={css.next} onClick={next}>
        This one
      </Btn>
    </CardPage>
  );
}

/** [14] */
function Hours({ next, back }: Props) {
  const saved = useSettings().myDay;
  const [my, setMy] = useState(saved ?? MY_DAY);
  return (
    <CardPage alone picture="plan" back={back} say="When is your day?" sub="Everything follows these hours. Drag an end to move it.">
      <div className={css.rows}>
        <HoursCard my={my} onChange={setMy} />
      </div>
      <Btn block size="lg" className={css.next} onClick={() => void saveMyDay(my).then(next)}>
        Next
      </Btn>
    </CardPage>
  );
}

/** [15] */
function Habits({ next, back }: Props) {
  const st = useSettings();
  return (
    <CardPage alone picture="steps" back={back} say="What do you want to do every day?">
      <div className={css.rows}>
        <NumberRow label="Steps" value={st.targets.steps} step={500} min={500} onChange={(steps) => updateSettings({ targets: { ...st.targets, steps } })} />
        <NumberRow label="Push-ups" value={st.pushupsADay} step={5} max={1000} onChange={(pushupsADay) => updateSettings({ pushupsADay })} />
        <NumberRow label="Plank" value={st.plankS} step={15} min={15} max={600} text={plank} onChange={(plankS) => updateSettings({ plankS })} />
        <NumberRow label="Read" value={st.targets.pages} max={1000} text={(n) => `${n} ${n === 1 ? 'page' : 'pages'}`} onChange={(pages) => updateSettings({ targets: { ...st.targets, pages } })} />
      </div>
      <Btn block size="lg" className={css.next} onClick={next}>
        Next
      </Btn>
      <div className={css.links}>
        <TextLink onClick={next}>Not every day. Skip this</TextLink>
      </div>
    </CardPage>
  );
}

/** [16] Asked one by one, and only when he taps. On the laptop there is nothing to allow. */
function Use({ next, back }: Props) {
  const { health, setHealth, notify, setNotify } = usePhoneState();
  const { access, allow } = useCalendarAccess();
  const steps = health?.kind === 'granted';
  const calendar = !!access?.read;
  const notes = notify === 'granted';
  const no = notify === 'denied' || health?.kind === 'denied';
  return (
    <CardPage alone picture="coffee" back={back} say="What may I use?" sub={isAndroid() ? undefined : 'Your steps and calendars come from your phone. Install the app there too, and this laptop shows them.'}>
      {isAndroid() && (
        <div className={css.rows}>
          <SwitchRow label="Your steps" hint="From your watch, read only" on={steps} onChange={async (on) => on && setHealth(await requestHealthAccess())} />
          <SwitchRow label="Your calendars" hint="So a plan never lands on a meeting" on={calendar} onChange={(on) => void (on && allow())} />
          <SwitchRow label="Notifications" hint="Six a day at most, never in a meeting" on={notes} onChange={async (on) => on && setNotify(await requestNotificationPermission())} />
        </div>
      )}
      {isAndroid() && no && <p className={css.say}>All of this is also in Settings, whenever you like.</p>}
      <Btn block size="lg" className={css.next} onClick={next}>
        {!isAndroid() ? 'Next' : steps || calendar || notes ? 'Done' : 'Not now'}
      </Btn>
    </CardPage>
  );
}

/** [17] */
function Mentor({ next, back }: Props) {
  const v = useVocab();
  return (
    <CardPage alone picture="mentor" back={back} say={`Meet ${v.mentor.name}`} sub={v.mentor.about}>
      <Btn block size="lg" className={css.next} onClick={next}>
        Start my first day
      </Btn>
    </CardPage>
  );
}
