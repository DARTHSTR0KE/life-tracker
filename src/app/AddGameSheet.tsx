import { useCallback, useState } from 'react';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { addGame, setHltbHours } from '../data/gamesRepo';
import { lookupHours, searchGames, type GameHit, type SearchProblem } from '../platform/gameSearch';
import { useVocab } from '../theme/themeStore';
import { useSearch } from './useSearch';
import { Searching } from './Searching';
import a from './add.module.css';

const PROBLEM: Record<SearchProblem, string> = {
  offline: 'You’re offline. Type the game in; you can add the cover later by adding it again.',
  signed_out: 'Game search needs you signed in (Settings → Account). You can type the game in meanwhile.',
  not_set_up: 'Game search isn’t set up yet. Type the game in for now.',
  failed: 'Game search didn’t answer. Type the game in for now.',
};

/**
 * Add a game: search IGDB (PS5 by default) or type it in. HowLongToBeat hours are looked up
 * after the game is saved, so a slow or broken lookup never blocks adding it.
 */
export function AddGameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const v = useVocab();
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const [manual, setManual] = useState(false);
  const run = useCallback(
    async (text: string) => {
      const r = await searchGames(text, all ? 'any' : 'ps5');
      return r;
    },
    [all],
  );
  const found = useSearch(q, run);

  const close = () => {
    setQ('');
    setManual(false);
    onClose();
  };

  const pick = async (h: GameHit) => {
    const platform = all ? (h.platforms.includes('PS5') ? 'PS5' : (h.platforms[0] ?? 'PS5')) : 'PS5';
    const game = await addGame({ title: h.title, igdb_id: h.igdbId, cover_url: h.coverUrl, platform });
    close();
    void lookupHours(h.title).then((hours) => (hours ? setHltbHours(game.id, hours) : undefined));
  };

  const problem = found.data && !found.data.ok ? found.data.problem : null;
  const results = found.data?.ok ? found.data.results : null;

  return (
    <Sheet open={open} title={v.games.addGame} onClose={close}>
      {manual ? (
        <ManualGame
          title={q.trim()}
          onBack={() => setManual(false)}
          onSave={async (title, hours) => {
            const game = await addGame({ title, est_hours: hours });
            close();
            if (!hours) void lookupHours(title).then((h) => (h ? setHltbHours(game.id, h) : undefined));
          }}
        />
      ) : (
        <div className={ui.stack}>
          <input className={ui.input} value={q} autoFocus placeholder="Game title" aria-label="Search games" onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <label className={ui.row}>
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Every platform (not only PS5)
          </label>
          <Searching on={found.loading}>Searching…</Searching>
          {(problem || found.failed) && <p className={a.note}>{PROBLEM[problem ?? 'failed']}</p>}
          {results && results.length === 0 && <p className={a.note}>Nothing found. Try fewer words, tick every platform, or type it in.</p>}
          {results && results.length > 0 && (
            <ul className={a.results}>
              {results.map((h) => (
                <li key={h.igdbId}>
                  <button type="button" className={a.hit} onClick={() => pick(h)}>
                    {h.coverUrl ? <img className={a.thumb} src={h.coverUrl} alt="" loading="lazy" /> : <span className={a.thumb} aria-hidden />}
                    <span className={a.hitText}>
                      <span className={a.hitTitle}>{h.title}</span>
                      <span className={a.hitSub}>{[h.year, h.platforms.slice(0, 3).join(', ')].filter(Boolean).join(', ')}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setManual(true)}>
            Type it in instead
          </button>
        </div>
      )}
    </Sheet>
  );
}

function ManualGame({ title: initial, onBack, onSave }: { title: string; onBack: () => void; onSave: (title: string, hours: number | null) => void }) {
  const [title, setTitle] = useState(initial);
  const [hours, setHours] = useState('');
  return (
    <form
      className={ui.stack}
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim()) onSave(title.trim(), Number(hours) || null);
      }}
    >
      <label className={ui.label} htmlFor="game-title">
        Title
      </label>
      <input id="game-title" className={ui.input} value={title} autoFocus onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
      <label className={ui.label} htmlFor="game-hours">
        Hours to beat (main story)
      </label>
      <input id="game-hours" className={ui.input} inputMode="numeric" value={hours} placeholder="Leave empty to look it up" onChange={(e) => setHours(e.target.value.replace(/[^\d]/g, ''))} />
      <p className={a.note}>Platform: PS5. The finish reward uses these hours; you can change them later.</p>
      <div className={a.row}>
        <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={onBack}>
          Search
        </button>
        <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!title.trim()}>
          Save
        </button>
      </div>
    </form>
  );
}
