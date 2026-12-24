import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { cx, Heading } from '../components/kit';
import ui from '../components/ui.module.css';
import { useNow, useSettings, useSpecialDay } from '../data/hooks';
import { endLive, startLive } from '../data/specialDaysRepo';
import { istClock, minuteOfDay } from '../rules/day';
import { lateUntil } from '../rules/myDay';
import { minToHm } from '../rules/route';
import * as rooms from '../scenes/rooms';
import { ScenePlayer } from '../scenes/ScenePlayer';
import { useThemeStore } from '../theme/themeStore';
import css from './live.module.css';

/** How many units wide a phone shows, so the two of them stand as tall as in the design. */
const PHONE_W = 304.7;
/** Where the picture ends below the street. */
const BOTTOM = 440;

const onResize = (cb: () => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
const useAspect = () => useSyncExternalStore(onResize, () => Math.round((window.innerHeight / Math.max(1, window.innerWidth)) * 50) / 50);

/** A date day or a movie night while it happens: the whole screen is theirs. */
export function LiveScreen() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const day = useSpecialDay(id);
  const now = useNow(20_000);
  // A stop at 00:30 comes after the one at 23:00.
  const from = lateUntil(useSettings().myDay);
  const aspect = useAspect();
  const [ending, setEnding] = useState(false);
  const start = params.get('start') === '1';

  const started = day?.started_at;
  useEffect(() => {
    if (!start || !day) return;
    if (started) setParams({}, { replace: true });
    else void startLive(day.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, day?.id, started, setParams]);
  // Ended here or on another device, or deleted: back to normal.
  const over = day === null || (!!day && !day.started_at && !start);
  useEffect(() => {
    if (over) navigate('/', { replace: true });
  }, [over, navigate]);
  if (!day || over) return null;

  const film = day.kind === 'movie_night';
  const minutes = day.started_at ? Math.max(0, Math.floor((now.getTime() - Date.parse(day.started_at)) / 60_000)) : 0;
  const { hour, minute } = istClock(now);
  const hm = minToHm(hour * 60 + minute);
  const next = film ? null : day.plan.find((p) => p.time && minuteOfDay(p.time, from) > minuteOfDay(hm, from));
  const title = film ? (day.apart ? 'Movie night, apart' : 'Movie night') : 'Date day';
  const sub = film
    ? [minutes < 1 ? 'Just started' : minutes < 90 ? `${minutes} minutes in` : `${Math.floor(minutes / 60)} hr ${minutes % 60} min in`, day.film].filter(Boolean).join(', ')
    : next
      ? `Next, ${next.time}: ${next.title}${next.place ? `, ${next.place}` : ''}`
      : 'Everything else can wait until tomorrow';
  return (
    <div className={css.page}>
      <LivePicture kind={film ? (day.apart ? 'apart' : 'movie') : 'date'} aspect={aspect} />
      <div className={css.scrim} />
      <header className={cx(css.head, film && day.apart && css.left)}>
        <Heading as="h1" size={film ? 'screen' : 'hero'} className={ui.shade}>
          {title}
        </Heading>
        <p className={ui.shade}>{sub}</p>
      </header>
      <button
        type="button"
        className={cx(ui.small, css.end)}
        disabled={ending}
        onClick={async () => {
          setEnding(true);
          await endLive(day.id);
          navigate('/', { replace: true });
        }}
      >
        {film ? 'End the film' : 'End the day'}
      </button>
    </div>
  );
}

function LivePicture({ kind, aspect }: { kind: 'date' | 'movie' | 'apart'; aspect: number }) {
  const theme = useThemeStore((s) => s.theme);
  const tall = aspect > 1;
  const viewH = tall ? Math.round(PHONE_W * aspect) : 400;
  const sky = tall ? Math.max(0, viewH - BOTTOM) : 0;
  const draw = useCallback(
    (w: number) => (kind === 'apart' ? rooms.movieApart(theme, w) : kind === 'movie' ? rooms.movie(theme, w, sky) : rooms.date(theme, w, { h: tall ? 190 : 225, sky })),
    [theme, kind, sky, tall],
  );
  const ar = useCallback(() => rooms.ownRoom(theme, 'ar'), [theme]);
  const ro = useCallback(() => rooms.ownRoom(theme, 'ro'), [theme]);
  if (kind === 'apart' && tall)
    return (
      <>
        <div className={css.top}>
          <ScenePlayer draw={ar} viewH={398} top={-24} />
        </div>
        <div className={css.bottom}>
          <ScenePlayer draw={ro} viewH={376} top={0} />
        </div>
        <svg className={css.split} viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden>
          <path d="M-10,63 L400,-1" stroke="#FFF1DC" strokeWidth="8" />
        </svg>
        <svg className={css.heart} width="50" height="50" viewBox="-25 -25 50 50" aria-hidden>
          <circle r="25" fill="#FF5C8A" />
          <path transform="translate(0 2) scale(1.5)" d="M0,10 C-16,-2 -9,-14 0,-6 C9,-14 16,-2 0,10Z" fill="#FFF" />
        </svg>
      </>
    );
  return (
    <div className={css.all}>
      <ScenePlayer draw={draw} viewH={viewH} top={tall ? BOTTOM - viewH : 0} />
    </div>
  );
}
