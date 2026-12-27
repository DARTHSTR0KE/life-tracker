// While it is on: [52] a day out for both, [53] a film each at home, and the film while it runs. The
// app is quiet meanwhile.
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bar, Btn, TextLink, Tick } from '../../components/kit';
import { CardPage, ListPage, Card } from '../../components/Page';
import { updateSettings } from '../../data/base';
import { useNow, useSettings, useSpecialDays, useTodayKey } from '../../data/hooks';
import { saveStops, tickStop } from '../../data/outingRepo';
import { hoursOf } from '../../data/settings';
import { endLive, startLive } from '../../data/specialDaysRepo';
import { istClock } from '../../rules/day';
import { daysTogether } from '../../rules/specialDays';
import { minToHm } from '../../rules/route';
import { useThemeStore } from '../../theme/themeStore';
import { worldArt } from '../../scenes/pictures';
import { useWide } from '../../theme/useWide';
import { backToWork, type Outing } from './outings';
import { weekday } from './planText';
import { useBack } from './PlanPage';
import { fullDay } from '../useDay';
import { stopNote } from './Stops';
import { useOuting } from './useOuting';
import css from './plan.module.css';

/** A film takes about this long; nobody asks how long it really is. */
const FILM_MIN = 120;
const COUNT_FROM = 10;

export function LivePage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const o = useOuting(id);
  const today = useTodayKey();
  const asked = params.get('start') === '1';
  const started = !!o?.started;
  // Date days and films on one sofa start at once; each at home they first count in together.
  const begin = asked && !!o?.day && !started && !(o.what === 'movie_night' && o.apart);
  useEffect(() => {
    if (begin) void startLive(id!);
    else if (asked && started) setParams({}, { replace: true });
  }, [begin, asked, started, id, setParams]);
  if (o === undefined || begin) return null;
  if (!o?.day) return <Navigate to="/" replace />;
  if (!o.started) {
    if (o.what === 'movie_night' && o.apart && (o.date === today || asked)) return <CountIn o={o} />;
    // Ended here or on another device: back to normal.
    return <Navigate to={o.date === today ? '/' : `/us/plan/${o.id}`} replace />;
  }
  if (o.what === 'movie_night') return <Playing o={o} />;
  return <DayOn o={o} />;
}

/** [52] */
function DayOn({ o }: { o: Outing }) {
  const navigate = useNavigate();
  const together = daysTogether(useSpecialDays(), o.date);
  const settings = useSettings();
  const [ending, setEnding] = useState(false);
  const next = o.stops.find((s) => !s.done) ?? null;
  const monday = backToWork(o.date, hoursOf(settings).workDays);
  const wide = useWide();
  const head = (
    <>
      <p className={css.nextWhen}>{next ? (next.time ? `Next, at ${next.time}` : 'Next') : o.stops.length ? 'That was everything' : 'Nothing to follow today'}</p>
      <h2 className={css.nextTitle}>{next?.title ?? 'Take your time'}</h2>
    </>
  );
  const list = o.stops.length > 0 && (
    <ul className={css.liveTicks} aria-label="Stops">
      {o.stops.map((s) => (
        <li key={s.id}>
          <Tick done={!!s.done} label={s.title} onChange={() => void tickStop(o, s.id)} />
          <span className={css.words}>
            <span className={s.done ? css.did : undefined}>{s.title}</span>
            <small>{[s.time, stopNote(s, o.date)].filter(Boolean).join(', ')}</small>
          </span>
        </li>
      ))}
    </ul>
  );
  const foot = (
    <>
      <p className={css.quietLine}>No reminders today.{monday ? ` Work waits till ${weekday(monday)}.` : ''}</p>
      <div className={css.buttons}>
        {next && (
          <Btn size="mid" icon="tick" onClick={() => void saveStops(o, o.stops.map((s) => (s.id === next.id ? { ...s, done: true } : s)))}>
            Done here
          </Btn>
        )}
        <Btn
          size="mid"
          line={!!next}
          disabled={ending}
          onClick={async () => {
            setEnding(true);
            await endLive(o.id);
            navigate('/', { replace: true });
          }}
        >
          End the day
        </Btn>
        {!next && (
          <Btn size="mid" line to={`/us/plan/${o.id}/edit`}>
            Change
          </Btn>
        )}
      </div>
    </>
  );
  return (
    <ListPage title={together ? `Day ${together.toLocaleString('en-IN')}` : o.title} sub={o.quiet ? fullDay(o.date) : `${o.title}, just the two of you`} picture="date" cols="minmax(0, 880px)">
      <Card label="The day" className={css.next}>
        {wide ? (
          <div className={css.liveWide}>
            <div>
              {head}
              {foot}
            </div>
            {list}
          </div>
        ) : (
          <>
            {head}
            {list}
            {foot}
          </>
        )}
      </Card>
    </ListPage>
  );
}

/** [53] Both tap Ready on his phone, then ten seconds count down. */
function CountIn({ o, again, onDone }: { o: Outing; /** After a pause. */ again?: boolean; onDone?: () => Promise<void> }) {
  const back = useBack(`/us/plan/${o.id}`);
  const theme = useThemeStore((s) => s.theme);
  const [ready, setReady] = useState({ ro: false, ar: false });
  const [left, setLeft] = useState<number | null>(null);
  const [snacks, setSnacks] = useState(false);
  const done = useRef(false);
  const both = ready.ro && ready.ar;
  useEffect(() => {
    if (left === null) return;
    if (left > 0) {
      const t = setTimeout(() => setLeft(left - 1), 1000);
      return () => clearTimeout(t);
    }
    if (done.current) return;
    done.current = true;
    void (onDone ? onDone() : startLive(o.id));
  }, [left, o.id, onDone]);
  const wait = () => {
    setLeft(null);
    setReady({ ro: false, ar: false });
    setSnacks(true);
  };
  if (left !== null)
    return (
      <CardPage picture="apart" back={wait} label="Counting down">
        <p className={css.count} role="timer" aria-live="off">
          {Math.max(1, left)}
        </p>
        <p className={css.onOne}>Press play on one</p>
        <div className={css.links}>
          <TextLink onClick={wait}>Wait, getting snacks</TextLink>
        </div>
      </CardPage>
    );
  const film = o.film ? `Put ${o.film} on` : 'Pick the film';
  return (
    <CardPage picture="apart" back={back} say={again ? 'Back to the film' : 'Press play together'} sub={snacks ? 'No rush. Tap when you’re both back.' : again ? 'Find the same second. I count, you both press play.' : `${film} and pause at the very start. I count, you both press play.`}>
      <div className={css.ready}>
        {(['ro', 'ar'] as const).map((who) => (
          <button key={who} type="button" aria-pressed={ready[who]} aria-label={who === 'ro' ? 'I’m ready' : 'Ar is ready'} onClick={() => setReady({ ...ready, [who]: !ready[who] })}>
            <img src={worldArt('head', theme, `-${who}`)} alt="" />
            <span>{ready[who] ? 'Ready' : 'Ready?'}</span>
          </button>
        ))}
      </div>
      <Btn block size="lg" className={css.save} disabled={!both} onClick={() => setLeft(COUNT_FROM)}>
        Count us in
      </Btn>
      <div className={css.links}>
        <TextLink onClick={wait}>Wait, getting snacks</TextLink>
      </div>
    </CardPage>
  );
}

const hm = (ms: number) => {
  const c = istClock(ms);
  return minToHm(c.hour * 60 + c.minute);
};

/** The film runs: how far in, a pause for both, and the end. */
function Playing({ o }: { o: Outing }) {
  const navigate = useNavigate();
  const now = useNow(15_000).getTime();
  const settings = useSettings();
  const film = settings.film?.id === o.id ? settings.film : null;
  const started = Date.parse(o.started!);
  const lost = film?.lostMin ?? 0;
  const paused = film?.pausedAt ? Date.parse(film.pausedAt) : null;
  const inMin = Math.max(0, Math.floor(((paused ?? now) - started) / 60_000 - lost));
  const [ending, setEnding] = useState(false);
  const pause = () => void updateSettings({ film: { id: o.id, pausedAt: new Date(now).toISOString(), lostMin: lost } });
  const go = async () => {
    await updateSettings({ film: { id: o.id, pausedAt: null, lostMin: lost + (Date.now() - paused!) / 60_000 } });
  };
  const end = async () => {
    setEnding(true);
    await endLive(o.id);
    if (film) await updateSettings({ film: null });
    navigate('/', { replace: true });
  };
  if (paused && o.apart) return <CountIn o={o} again onDone={go} />;
  const left = Math.max(0, FILM_MIN - inMin);
  return (
    <CardPage
      picture={o.picture}
      back="/"
      say={o.film ?? (paused ? 'On pause' : o.who === 'both' ? 'Playing for both of you' : 'The film is on')}
      sub={paused ? `${inMin} min in, on pause` : left ? `${inMin < 1 ? 'Just started' : `${inMin} min in`}, until about ${hm(now + left * 60_000)}` : `${Math.floor(inMin / 60)} hr ${inMin % 60} min in`}
    >
      <div className={css.meter}>
        <Bar value={inMin / FILM_MIN} label="How far in" />
      </div>
      <p className={css.quietLine}>{o.who === 'me' ? 'Nobody disturbs you meanwhile.' : `Nobody disturbs ${o.who === 'both' ? 'the two of you' : 'you'} meanwhile.`}</p>
      <Btn block size="lg" className={css.save} icon={paused ? 'play' : 'pause'} onClick={() => (paused ? void go() : pause())}>
        {paused ? 'Go on' : o.who === 'both' ? 'Pause for both' : 'Pause'}
      </Btn>
      <div className={css.links}>
        <TextLink onClick={() => void end()} label={ending ? 'Stopping' : undefined}>
          {left ? 'Stop here for tonight' : 'The end'}
        </TextLink>
      </div>
    </CardPage>
  );
}
