// [42] One game: a limit for tonight, Play, and a question when the time is over.
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Btn, TextLink } from '../../components/kit';
import { NumberSheet } from '../../components/NumberSheet';
import { CardPage } from '../../components/Page';
import { Ask, Chips, GoRow, Row, Stepper } from '../../components/rows';
import { updateSettings } from '../../data/base';
import { db, type Game, type GameSession } from '../../data/db';
import { gameHours, paidHours, setAim, setLengths, moveToUpNext, play, playOn, removeGame, restoreGame, setGameHours, stopSession, stoppedOnTime } from '../../data/gamesRepo';
import { useGone, useNow, useRunningSession, useSettings, useTodayKey } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { bedtimeAt } from '../../data/settings';
import { RULES } from '../../rules/config';
import { istClock } from '../../rules/day';
import { lookupHours } from '../../platform/gameSearch';
import { AIM_WORDS, AIMS, gameFinishDay, gameFinishPoints, playProgress } from '../../rules/media';
import { PLAY_STEPS, playOver } from '../../rules/tonight';
import { AddTimeSheet, sessionDay } from '../AddTimeSheet';
import { useFeedback } from '../feedback';
import tasks from '../tasks/tasks.module.css';
import { About, longDate } from './BookPage';
import { Felt } from './HowItWas';
import { hrs, itemLine, nextLine, useShelf, type Item, type Shelf } from './useShelf';
import css from './shelf.module.css';
import { time12 } from '../../rules/clock12';

/** "45 min", "1 h", "1 h 30". */
export const playLength = (min: number): string => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ''}`);
const minutesOf = (s: GameSession, now: Date) => Math.max(0, Math.floor((now.getTime() - Date.parse(s.started_at)) / 60_000));

export function GamePage() {
  const { id = '' } = useParams();
  const s = useShelf();
  const x = s.find(id);
  const gone = useGone('games', id);
  if (x?.kind !== 'game') return gone ? <Navigate to="/shelf" replace /> : null;
  return <TheGame key={id} s={s} x={x} game={x.it} />;
}

function TheGame({ s, x, game }: { s: Shelf; x: Item & { kind: 'game' }; game: Game }) {
  const navigate = useNavigate();
  const now = useNow(15_000);
  const report = useFeedback((f) => f.report);
  const time = useSearchParams()[0].get('time');
  const [more, setMore] = useState(!!time);
  const [min, setMin] = useState<number | null>(null);
  const length = min ?? s.settings.playMin;
  const timer = s.running?.game_id === game.id ? s.running : null;
  const going = game.status === 'playing';
  const full = !going && s.playing.length >= RULES.game.maxPlaying;
  const at = PLAY_STEPS.indexOf(length);
  const { hour } = istClock(now);
  const back = () => navigate('/shelf');
  const step = (by: number) => {
    const next = PLAY_STEPS[(at < 0 ? PLAY_STEPS.indexOf(60) : at) + by];
    setMin(next);
    void updateSettings({ playMin: next });
  };
  return (
    <CardPage picture="game" back={back} say={game.title}>
      <About x={x} line={game.status === 'finished' ? `Finished on ${longDate(game.finished_at ?? s.day)}` : timer ? (minutesOf(timer, now) ? `Playing for ${playLength(minutesOf(timer, now))}` : 'Playing now') : going || game.hours_logged ? itemLine(x) : nextLine(x)}>
        <StoryLine game={game} />
      </About>
      <Lengths game={game} />
      {game.status !== 'finished' && !timer && (
        <div className={css.set}>
          <Row title={hour >= 17 || hour < 4 ? 'Tonight' : 'Today'} small={length ? 'I’ll say when it’s time to stop' : 'I won’t say anything'}>
            <Stepper label="How long" value={length ? playLength(length) : 'No end'} less={at > 0 ? () => step(-1) : null} more={at < PLAY_STEPS.length - 1 ? () => step(1) : null} />
          </Row>
        </div>
      )}
      {timer ? (
        <Btn block size="lg" className={tasks.save} onClick={() => void stopSession()}>
          Stop playing
        </Btn>
      ) : (
        game.status !== 'finished' && (
          <Btn block size="lg" className={tasks.save} disabled={full} onClick={() => void play(game.id, length)}>
            Play
          </Btn>
        )
      )}
      {full && <p className={css.aside}>Three games are on the go. Put one back on the shelf first.</p>}
      <div className={tasks.links}>
        {timer && <TextLink onClick={() => void playOn(20)}>20 more minutes</TextLink>}
        {going && !timer && <TextLink onClick={() => void moveToUpNext(game.id).then(back)}>Put it back on the shelf</TextLink>}
        <TextLink quiet onClick={() => setMore(!more)}>
          {more ? 'Less' : 'More'}
        </TextLink>
      </div>
      {more && <More s={s} x={x} game={game} open={time} onRemoved={() => (report(NOTHING, { text: 'Taken off the shelf', undo: () => restoreGame(game.id) }), back())} back={back} />}
    </CardPage>
  );
}

function StoryLine({ game }: { game: Game }) {
  const h = gameHours(game);
  const p = playProgress(game.hours_logged, h);
  const today = useTodayKey();
  const by = useLiveQuery(async () => (game.status === 'playing' ? gameFinishDay(h - game.hours_logged, await db.game_sessions.where('game_id').equals(game.id).filter((g) => !g.deleted_at && !!g.ended_at).toArray(), today) : null), [game, h, today]);
  if (!h) return <p className={css.say}>I don’t know how long it takes. You can say so under More.</p>;
  if (game.status !== 'finished' && p.over) return <p className={css.say}>Past the usual {hrs(h)} hours. Take your time.</p>;
  if (by) return <p className={css.say}>{hrs(Math.round((h - game.hours_logged) * 2) / 2)} hours to go. Around {longDate(by)}, the way you play now.</p>;
  return <p className={css.say}>{game.hltb_main_hours ? `${WHAT[game.aim ?? 'story']} takes most people ${hrs(h)} hours.` : `You think it takes ${hrs(h)} hours.`}</p>;
}
const WHAT = { story: 'The story', plus: 'The story with extras', all: 'Everything in it' } as const;

/** What he plays it for, with how long that takes (docs/FEATURE-ROUND-4.md § 17). A game of before is looked up once more. */
const asked = new Set<string>();
function Lengths({ game }: { game: Game }) {
  const { id, title, est_hours, plus_hours, all_hours, status } = game;
  useEffect(() => {
    if (status === 'finished' || est_hours || plus_hours || all_hours || asked.has(id)) return;
    asked.add(id);
    void lookupHours(title).then((l) => (l ? setLengths(id, l) : undefined));
  }, [id, title, est_hours, plus_hours, all_hours, status]);
  const known = [game.hltb_main_hours, plus_hours, all_hours];
  const some = AIMS.map((value, i) => ({ value, h: known[i] })).filter((a) => a.h);
  if (status === 'finished' || some.length < 2) return null;
  return (
    <div className={css.lengths}>
      <Ask>You play it for</Ask>
      <Chips
        label="You play it for"
        value={game.aim ?? 'story'}
        options={some.map(({ value, h }) => ({ value, label: <>{AIM_WORDS[value]} <small>{hrs(h!)} h</small></> }))}
        onChange={(aim) => void setAim(id, aim)}
      />
    </div>
  );
}

function More({ s, x, game, open, onRemoved, back }: { s: Shelf; x: Item; game: Game; open: string | null; onRemoved: () => void; back: () => void }) {
  const [hours, setHours] = useState(false);
  const [time, setTime] = useState<{ editing: GameSession | null } | null>(null);
  const settings = useSettings();
  const toBeat = gameHours(game);
  const log = useLiveQuery(
    async () => (await db.game_sessions.where('game_id').equals(game.id).filter((g) => !g.deleted_at && !!g.ended_at).toArray()).sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, 10),
    [game.id],
    [] as GameSession[],
  );
  // From the question in the morning: straight to the time that is not right.
  useEffect(() => {
    if (open) void db.game_sessions.get(open).then((g) => g && !g.deleted_at && setTime({ editing: g }));
  }, [open]);
  const going = game.status === 'playing';
  return (
    <div className={css.more}>
      {going && <GoRow line plain title="Finished it" note={`+${gameFinishPoints(paidHours(game)).toLocaleString('en-IN')}`} onClick={() => void s.finish(x).then(back)} />}
      {game.status !== 'finished' && (
        <Row title="Played without the clock">
          {going && (
            <span className={css.adds}>
              <TextLink label={`Add 30 minutes to ${game.title}`} onClick={() => void s.addTime(game, 30)}>
                +30 min
              </TextLink>
              <TextLink label={`Add 1 hour to ${game.title}`} onClick={() => void s.addTime(game, 60)}>
                +1 h
              </TextLink>
            </span>
          )}
        </Row>
      )}
      {game.status !== 'finished' && <GoRow line title="Add time on a day" onClick={() => setTime({ editing: null })} />}
      {game.status === 'finished' && <Felt x={x} />}
      {!game.hltb_main_hours && <GoRow line title="Hours it takes" note={toBeat ? hrs(toBeat) : 'Not set'} onClick={() => setHours(true)} />}
      {game.platform && <Row title="Played on">{<span className={css.sub}>{game.platform}</span>}</Row>}
      <GoRow line plain title="Take it off the shelf" onClick={() => void removeGame(game.id).then(onRemoved)} />
      {log.length > 0 && (
        <>
          <Ask>When you played</Ask>
          {log.map((g) => (
            <GoRow key={g.id} line title={longDate(sessionDay(g))} note={playLength(g.minutes ?? 0)} onClick={() => setTime({ editing: g })} />
          ))}
        </>
      )}
      {going && <p className={css.aside}>Bedtime is at {time12(bedtimeAt(settings))}.</p>}
      {hours && <NumberSheet open title="How many hours does it take?" initial={Math.round(toBeat)} onClose={() => setHours(false)} onSave={(n) => void setGameHours(game.id, n || null)} />}
      {time && <AddTimeSheet open gameId={game.id} title={game.title} editing={time.editing} onClose={() => setTime(null)} />}
    </div>
  );
}

const FORGOTTEN_MIN = 30;
/** His own limit is over: a question, wherever he is in the app. */
export function PlayAsk() {
  const now = useNow(15_000);
  const settings = useSettings();
  const running = useRunningSession();
  const game = useLiveQuery(() => (running ? db.games.get(running.game_id) : undefined), [running?.game_id]);
  const limit = settings.playLimit;
  if (!running || !game || !limit || !playOver(limit, running, now.getTime())) return null;
  const over = Math.floor((now.getTime() - Date.parse(limit.at)) / 60_000);
  const planned = Math.max(1, Math.round((Date.parse(limit.at) - Date.parse(running.started_at)) / 60_000));
  const forgotten = over >= FORGOTTEN_MIN;
  return (
    <CardPage picture="game" say={forgotten ? 'Still playing?' : 'Time to stop'} sub={forgotten ? `The clock of ${game.title} has run for ${playLength(minutesOf(running, now))}.` : `${playLength(planned)} of ${game.title}, as you wanted.`}>
      <Btn block size="lg" className={tasks.save} onClick={() => void (forgotten ? stoppedOnTime() : stopSession())}>
        {forgotten ? `I stopped after ${playLength(planned)}` : 'Stop here'}
      </Btn>
      <div className={tasks.links}>
        {forgotten && <TextLink onClick={() => void stopSession()}>Stop now</TextLink>}
        <TextLink onClick={() => void playOn(20)}>20 more minutes</TextLink>
      </div>
    </CardPage>
  );
}
