import { useCallback, useEffect, useState } from 'react';
import { Btn, cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { useNow } from '../../data/hooks';
import { sendToWatch, watchStatus, type WatchStatus } from '../../platform/watch';
import { istTime } from '../../rules/calendar';
import { dayKey } from '../../rules/day';
import { vocabulary } from '../../theme/vocabulary';
import { shortDate } from '../plans/planText';
import { Part, Row } from './parts';
import css from './settings.module.css';

const KIND: Record<string, string> = { '': '', date: ', date day', movie: ', movie night', apart: ', movie night apart' };
/** "vicedate" → "Vice Nights, date day". */
function faceName(face: string): string | null {
  const theme = (['vice', 'skyline', 'firstlight'] as const).find((t) => face.startsWith(t));
  const kind = theme && KIND[face.slice(theme.length)];
  return theme && kind !== undefined ? vocabulary[theme].themeName + kind : null;
}

/** The watch: found or not, its face, when plans went out, and one button. Only on the phone. */
export function WatchPage() {
  const now = useNow();
  const [st, setSt] = useState<WatchStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const check = useCallback(() => void watchStatus().then(setSt), []);
  useEffect(() => {
    check();
    const seen = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [check]);

  if (!st) return <p className={cx(ui.big, css.intro)}>Looking for your watch…</p>;
  if (!st.watch) return <p className={cx(ui.big, css.intro)}>No watch with this phone right now. Once it is connected in the Galaxy Wearable app, it shows up here.</p>;
  if (!st.app)
    return (
      <p className={cx(ui.big, css.intro)}>
        {st.watch} is here. It still needs the Life Tracker watch app, which goes on once from the laptop: open life-tracker-watch.zip there and follow “Read me”.
      </p>
    );
  const send = async () => {
    setBusy(true);
    setSaid(null);
    const sent = await sendToWatch();
    setSaid(sent ? 'Sent. A new face can take a minute to show.' : 'Your watch is out of reach. Your plans go to it by themselves when it is near.');
    setBusy(false);
    check();
  };
  const sentDay = st.sentAt ? dayKey(new Date(st.sentAt), 0) : null;
  const sent = sentDay && `${sentDay === dayKey(now, 0) ? 'Today' : shortDate(sentDay)}, ${istTime(st.sentAt)}`;
  const face = st.face && faceName(st.face);
  return (
    <>
      <p className={cx(ui.big, css.intro)}>The Round trip face follows your theme. On date days and movie nights it changes by itself.</p>
      <Part title="Your watch">
        <Row label={st.watch} hint={st.near ? 'Connected, with the watch app' : 'Not near right now'} />
        <Row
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
        />
        <Row label="Plans last sent" hint={sent ?? 'Not yet'} />
        {st.old && <Row label="There is a newer watch app" hint="It also says how many tasks are left. Put it on from the laptop, like the first time. Everything else works as it is." />}
      </Part>
      <Btn block className={css.after} onClick={() => void send()} disabled={busy}>
        {busy ? 'Sending…' : 'Send to my watch'}
      </Btn>
      <p className={cx(ui.faint, css.after)} role="status">
        {said ?? 'You rarely need this. New plans go to the watch by themselves.'}
      </p>
    </>
  );
}
