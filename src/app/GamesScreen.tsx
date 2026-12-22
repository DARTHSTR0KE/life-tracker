import { useState } from 'react';
import { CalendarPlus, Gamepad2, Plus, Square, Timer } from 'lucide-react';
import { CAST } from '../characters/cast';
import { Character } from '../components/Character';
import { List, ListRow } from '../components/ListRow';
import { SectionTitle } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Game, GameSession } from '../data/db';
import { finishGame, gameHours, logPlay, moveToUpNext, removeGame, restoreHours, setGameHours, startPlaying, startSession, stopSession } from '../data/gamesRepo';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { RULES } from '../rules/config';
import { AddTimeSheet, sessionDay } from './AddTimeSheet';
import { useGames, useNow, useRunningSession, useTodayKey } from '../data/hooks';
import { gameFinishPoints, playProgress } from '../rules/media';
import { money, moneyShort, useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { AddGameSheet } from './AddGameSheet';
import { useFeedback } from './feedback';
import { NumberSheet } from './TodayScreen';
import { NOTHING } from '../data/outcome';
import s from './books.module.css';

const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });
const h1 = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Garage / Ops: a "now playing" player like Books. Play time fills the bar; only finishing pays. */
export function GamesScreen() {
  const v = useVocab();
  const theme = useThemeStore((st) => st.theme);
  const games = useGames();
  const running = useRunningSession();
  const day = useTodayKey();
  const report = useFeedback((st) => st.report);
  const [adding, setAdding] = useState(false);
  const [hoursFor, setHoursFor] = useState<Game | null>(null);
  const [picked, setPicked] = useState<Game | null>(null);
  const [showFinished, setShowFinished] = useState(false);
  const [timeFor, setTimeFor] = useState<{ game: Game; editing?: GameSession } | null>(null);
  const log = useLiveQuery(
    async () =>
      picked
        ? (await db.game_sessions.where('game_id').equals(picked.id).filter((x) => !x.deleted_at && !!x.ended_at).toArray()).sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, 10)
        : [],
    [picked?.id],
    [] as GameSession[],
  );

  const playing = games
    .filter((g) => g.status === 'playing')
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const current = playing[0];
  const full = playing.length >= RULES.game.maxPlaying;
  const queue = games.filter((g) => g.status === 'backlog').sort((a, b) => a.created_at.localeCompare(b.created_at));
  const finished = games.filter((g) => g.status === 'finished').sort((a, b) => (b.finished_at ?? '').localeCompare(a.finished_at ?? ''));
  const thisYear = finished.filter((g) => (g.finished_at ?? '').startsWith(day.slice(0, 4))).length;

  const plus = async (g: Game, minutes: number) => {
    const before = g.hours_logged;
    await logPlay(g.id, minutes);
    report(NOTHING, { undo: () => restoreHours(g.id, before) });
  };

  return (
    <div className={s.screen}>
      <div className={s.top}>
        <span>{current?.platform ?? 'PS5'}</span>
        <span>{fill(v.games.year, { n: thisYear })}</span>
      </div>

      {current ? (
        playing.map((g) => (
          <Player
            key={g.id}
            game={g}
            compact={playing.length > 1}
            running={running?.game_id === g.id ? running : undefined}
            onOpen={() => setPicked(g)}
            onPlus={(m) => plus(g, m)}
            onAddTime={() => setTimeFor({ game: g })}
            onTimer={async () => (running?.game_id === g.id ? stopSession() : startSession(g.id))}
            onSetHours={() => setHoursFor(g)}
            onFinish={async () => report(await finishGame(g.id))}
          />
        ))
      ) : (
        <div className={s.empty}>
          <Character id={CAST[theme].companion} pose="wave" size={150} />
          <h1 className={s.title}>{v.titles.games}</h1>
          <p className={s.emptyText}>{v.games.empty}</p>
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.big} ${ui.block}`} onClick={() => setAdding(true)}>
            {v.games.addGame}
          </button>
        </div>
      )}

      <section className={s.section}>
        {queue.length > 0 && <SectionTitle title={v.games.upNext} />}
        <List>
          {queue.map((g) => (
            <ListRow
              key={g.id}
              leading={<Thumb game={g} />}
              title={g.title}
              sub={gameHours(g) ? fill(v.games.toBeat, { h: h1(gameHours(g)) }) : v.games.noHours}
              value={<span className={s.reward}>+{moneyShort(v, gameFinishPoints(gameHours(g)))}</span>}
              onClick={() => setPicked(g)}
            />
          ))}
        </List>
        {current && (
          <button type="button" className={s.addRow} onClick={() => setAdding(true)}>
            <Plus size={18} aria-hidden /> {v.games.addGame}
          </button>
        )}
      </section>

      {finished.length > 0 && (
        <section className={s.section}>
          <button type="button" className={s.toggle} onClick={() => setShowFinished(!showFinished)} aria-expanded={showFinished}>
            {v.games.finished} · {finished.length}
          </button>
          {showFinished && (
            <List>
              {finished.map((g) => (
                <ListRow
                  key={g.id}
                  leading={<Thumb game={g} />}
                  title={g.title}
                  sub={[g.finished_at ? dayFmt.format(new Date(g.finished_at)) : null, g.hours_logged ? `${h1(g.hours_logged)} h` : null].filter(Boolean).join(' · ') || undefined}
                  value={<span className={s.reward}>+{moneyShort(v, gameFinishPoints(gameHours(g)))} earned</span>}
                />
              ))}
            </List>
          )}
        </section>
      )}

      <AddGameSheet open={adding} onClose={() => setAdding(false)} />
      <AddTimeSheet open={!!timeFor} gameId={timeFor?.game.id ?? ''} title={timeFor?.game.title ?? ''} editing={timeFor?.editing ?? null} onClose={() => setTimeFor(null)} />
      <NumberSheet
        open={!!hoursFor}
        title="Hours to beat (main story)"
        initial={hoursFor ? Math.round(gameHours(hoursFor)) : 0}
        onClose={() => setHoursFor(null)}
        onSave={(n) => hoursFor && setGameHours(hoursFor.id, n || null)}
      />
      <Sheet open={!!picked} title={picked?.title ?? ''} onClose={() => setPicked(null)}>
        {picked && (
          <div className={ui.stack}>
            <p className={ui.muted}>
              {[picked.platform, gameHours(picked) ? fill(v.games.toBeat, { h: h1(gameHours(picked)) }) : v.games.noHours, picked.hours_logged ? fill(v.games.logged, { h: h1(picked.hours_logged) }) : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {picked.status === 'backlog' && (
              <>
                <button type="button" className={`${ui.btn} ${ui.primary}`} disabled={full} onClick={async () => (await startPlaying(picked.id), setPicked(null))}>
                  Play this now
                </button>
                {full && <p className={ui.faint}>{RULES.game.maxPlaying} games are Playing. Move one back to Up next first.</p>}
              </>
            )}
            {picked.status === 'playing' && (
              <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={async () => (await moveToUpNext(picked.id), setPicked(null))}>
                Move to Up next
              </button>
            )}
            {picked.status !== 'finished' && (
              <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => (setTimeFor({ game: picked }), setPicked(null))}>
                Add time
              </button>
            )}
            {picked.status === 'playing' && (
              <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={async () => (report(await finishGame(picked.id)), setPicked(null))}>
                {v.games.finishGame} · +{money(v, gameFinishPoints(gameHours(picked)))}
              </button>
            )}
            <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => (setHoursFor(picked), setPicked(null))}>
              Set hours to beat
            </button>
            <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={async () => (await removeGame(picked.id), setPicked(null))}>
              Remove
            </button>
            {log.length > 0 && (
              <>
                <SectionTitle title="Play log" note="Tap one to change it" />
                <List>
                  {log.map((x) => (
                    <ListRow
                      key={x.id}
                      title={dayFmt.format(new Date(`${sessionDay(x)}T12:00:00+05:30`))}
                      value={<span>{x.minutes != null && x.minutes >= 60 ? `${Math.floor(x.minutes / 60)} h ${x.minutes % 60} min` : `${x.minutes ?? 0} min`}</span>}
                      onClick={() => (setTimeFor({ game: picked, editing: x }), setPicked(null))}
                    />
                  ))}
                </List>
              </>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Thumb({ game }: { game: Game }) {
  return game.cover_url ? <img className={s.thumb} src={game.cover_url} alt="" loading="lazy" /> : <span className={s.thumb} aria-hidden />;
}

function Player({
  game,
  compact,
  running,
  onOpen,
  onPlus,
  onAddTime,
  onTimer,
  onSetHours,
  onFinish,
}: {
  game: Game;
  /** More than one game is Playing: a smaller cover, one block per game. */
  compact?: boolean;
  running?: GameSession;
  onOpen: () => void;
  onPlus: (minutes: number) => void;
  onAddTime: () => void;
  onTimer: () => void;
  onSetHours: () => void;
  onFinish: () => void;
}) {
  const v = useVocab();
  const now = useNow(running ? 15_000 : 60_000);
  const toBeat = gameHours(game);
  const progress = playProgress(game.hours_logged, toBeat);
  const pct = progress.pct;
  const pays = gameFinishPoints(toBeat);
  const elapsed = running ? Math.max(0, Math.floor((now.getTime() - Date.parse(running.started_at)) / 60_000)) : 0;
  return (
    <div className={compact ? s.playerCompact : undefined}>
      <button type="button" className={s.coverBtn} onClick={onOpen} aria-label={`${game.title}: options`}>
        {game.cover_url ? (
          <img className={s.cover} src={game.cover_url} alt="" />
        ) : (
          <span className={s.cover} aria-hidden>
            <Gamepad2 size={36} strokeWidth={1.4} />
            <span className={s.coverTitle}>{game.title}</span>
          </span>
        )}
      </button>
      <div className={s.meta}>
        <span className={s.author}>{v.games.nowPlaying}</span>
        <h1 className={s.title}>{game.title}</h1>
      </div>

      <div className={s.scrub}>
        <div className={s.track} role="progressbar" aria-label="Hours played" aria-valuemin={0} aria-valuemax={toBeat || undefined} aria-valuenow={game.hours_logged}>
          <div className={s.fill} style={{ width: `${pct * 100}%` }} />
          {toBeat ? <div className={s.knob} style={{ left: `${pct * 100}%` }} /> : null}
        </div>
        <div className={s.scrubLabels}>
          <span>{fill(v.games.logged, { h: h1(game.hours_logged) })}</span>
          {toBeat ? (
            <span>{progress.over ? `Past the usual ${h1(toBeat)} h · still playing` : fill(v.games.toBeat, { h: h1(toBeat) })}</span>
          ) : (
            <button type="button" className={s.toggle} onClick={onSetHours}>
              {v.games.noHours} · Set
            </button>
          )}
        </div>
      </div>

      <div className={s.controls}>
        <button type="button" className={s.ctl} onClick={() => onPlus(30)} aria-label="Plus 30 minutes">
          +30m
        </button>
        <button type="button" className={`${s.ctl} ${s.ctlMain}`} onClick={() => onPlus(60)} aria-label="Plus 1 hour">
          +1 h
        </button>
        <button type="button" className={s.ctl} onClick={onAddTime} aria-label={`Add time to ${game.title}`}>
          <CalendarPlus size={22} aria-hidden />
        </button>
        <button type="button" className={`${s.ctl} ${s.ctlSet}`} onClick={onTimer} aria-pressed={!!running} aria-label={running ? v.games.stopSession : v.games.startSession}>
          {running ? <Square size={22} aria-hidden /> : <Timer size={24} aria-hidden />}
        </button>
      </div>
      <p className={`${s.today} ${running ? s.running : ''}`} aria-live="polite">
        {running ? `${v.games.stopSession}: ${elapsed >= 60 ? `${Math.floor(elapsed / 60)} h ${elapsed % 60} min` : `${elapsed} min`} so far` : `${v.games.startSession}: tap the timer`}
      </p>
      <p className={s.today}>{fill(v.games.pays, { pts: money(v, pays) })}</p>
      <button type="button" className={`${ui.btn} ${ui.primary} ${ui.big} ${s.finish}`} onClick={onFinish}>
        {v.games.finishGame} · +{moneyShort(v, pays)}
      </button>
      {!compact && <p className={s.hint}>{v.games.bedtime}</p>}
    </div>
  );
}
