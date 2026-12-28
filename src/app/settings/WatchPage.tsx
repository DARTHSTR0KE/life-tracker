import { useCallback, useEffect, useState } from 'react';
import { Btn } from '../../components/kit';
import { updateSettings } from '../../data/base';
import { useNow, useSettings } from '../../data/hooks';
import type { WatchSettings } from '../../data/settings';
import { isAndroid } from '../../platform/native';
import { useStepsCheck } from '../../platform/stepsCheck';
import { sendToWatch, watchStatus, type WatchStatus } from '../../platform/watch';
import { dayKey } from '../../rules/day';
import { useThemeStore } from '../../theme/themeStore';
import { THEMES, vocabulary, type ThemeId } from '../../theme/vocabulary';
import { shortDate } from '../plans/planText';
import { BuzzTest } from './BuzzTest';
import { LastBuzzes } from './LastBuzzes';
import { Group, More, PickRow, Say, SwitchRow, ValueRow } from './parts';
import { agoWords } from './StepsCard';
import css from './settings.module.css';
import { at12 } from '../../rules/clock12';

const KIND: Record<string, string> = { '': '', special: ', a day for two' };
/** "vicespecial" → "Vice Nights, a day for two". */
function faceName(face: string): string | null {
  const theme = (['vice', 'skyline', 'firstlight'] as const).find((t) => face.startsWith(t));
  const kind = theme && KIND[face.slice(theme.length)];
  return theme && kind !== undefined ? vocabulary[theme].themeName + kind : null;
}

/** The watch with this phone, asked again whenever the app comes back. Undefined while it looks; null on the laptop. */
export function useWatchStatus() {
  const [st, setSt] = useState<WatchStatus | null | undefined>(isAndroid() ? undefined : null);
  const check = useCallback(() => void (isAndroid() && watchStatus().then(setSt)), []);
  useEffect(() => {
    check();
    const seen = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [check]);
  return { st, check };
}

/** The watch: its world, what it buzzes for, and, on the phone, what is on it. */
export function WatchPage() {
  const s = useSettings();
  const theme = useThemeStore((x) => x.theme);
  const { st, check } = useWatchStatus();
  const set = (patch: Partial<WatchSettings>) => updateSettings({ watch: { ...s.watch, ...patch } });
  return (
    <>
      <WatchHere st={st} />
      <Group label="What it does">
        <SwitchRow label="Same world as the phone" on={s.watch.world === null} onChange={(same) => set({ world: same ? null : theme })} />
        {s.watch.world !== null && <PickRow<ThemeId> label="World of the watch" value={s.watch.world} options={THEMES.map((value) => ({ value, label: vocabulary[value].themeName }))} onChange={(world) => set({ world })} />}
        <SwitchRow label="Buzz for “How’s it going?”" on={s.asks.watch} onChange={(watch) => updateSettings({ asks: { ...s.asks, watch } })} />
        <SwitchRow label="Tasks with a time" hint="10 minutes before, and at the time" on={s.watch.tasks} onChange={(tasks) => set({ tasks })} />
        <SwitchRow label="Buzz when it’s time to leave" on={s.watch.leave} onChange={(leave) => set({ leave })} />
        <SwitchRow label="Buzz when a clock ends" on={s.watch.clock} onChange={(clock) => set({ clock })} />
        {isAndroid() && <StepsLine />}
        {isAndroid() && <BuzzTest />}
        {isAndroid() && <LastBuzzes />}
        {st?.watch && st.app && (
          <More>
            <WatchMore st={st} check={check} />
          </More>
        )}
      </Group>
    </>
  );
}

function StepsLine() {
  const { readAt } = useStepsCheck();
  const now = useNow(30_000);
  return <ValueRow label="Steps" value={readAt ? `Read ${agoWords(readAt, now)}` : 'Not read yet'} />;
}

/** Only when something is missing. */
function WatchHere({ st }: { st: WatchStatus | null | undefined }) {
  if (st === null || (st?.watch && st.app)) return null;
  return (
    <Group label="Your watch">
      <Say>
        {!st
          ? 'Looking for your watch…'
          : !st.watch
            ? 'No watch near. Connect it in Galaxy Wearable and it shows up here.'
            : `${st.watch} is here. It still needs the Life Tracker watch app, which goes on once from the laptop: open life-tracker-watch.zip there and follow “Read me”.`}
      </Say>
    </Group>
  );
}

function WatchMore({ st, check }: { st: WatchStatus; check: () => void }) {
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const send = async () => {
    setBusy(true);
    setSaid(null);
    const sent = await sendToWatch();
    setSaid(sent ? 'Sent. A new face can take a minute to show.' : 'Your watch is out of reach. Your plans go to it by themselves when it is near.');
    setBusy(false);
    check();
  };
  const sentDay = st.sentAt ? dayKey(new Date(st.sentAt), 0) : null;
  const face = st.face && faceName(st.face);
  return (
    <>
      <ValueRow label={st.watch!} value={st.near ? 'Connected' : 'Not near'} />
      <ValueRow
        label="Watch face"
        hint={
          st.problem === 'unsupported'
            ? 'Needs Wear OS 6. Check for a software update on the watch.'
            : st.problem
              ? 'It did not go on. Restart the watch, then send again.'
              : !face
                ? 'Not on the watch yet'
                : st.active
                  ? face
                  : `${face}. To show it, hold your watch face and choose Round trip.`
        }
        value={null}
      />
      <ValueRow label="Plans last sent" value={sentDay ? `${sentDay === dayKey(now, 0) ? 'Today' : shortDate(sentDay)}, ${at12(st.sentAt)}` : 'Not yet'} />
      {st.old && <Say quiet>There is a newer watch app. Put it on from the laptop, like the first time. Everything else works as it is.</Say>}
      <Btn block ghost className={css.yes} onClick={() => void send()} disabled={busy}>
        {busy ? 'Sending…' : 'Send to my watch'}
      </Btn>
      <p className={css.quiet} role="status">
        {said ?? 'You rarely need this. New plans go to the watch by themselves.'}
      </p>
    </>
  );
}
