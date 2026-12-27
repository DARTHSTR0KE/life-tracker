// The wrap over the whole screen: /year/2027, or /year/example?world=skyline with made-up numbers.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { exampleYear } from '../../content/yearExample';
import { now } from '../../data/base';
import { useHidden } from '../../data/onlyMine';
import { noteWrap, readYear, useWrapNote } from '../../data/yearRepo';
import { RULES } from '../../rules/config';
import { onlyMineYear, wrapYear, type WrapWish, type Year } from '../../rules/year';
import { useThemeStore } from '../../theme/themeStore';
import { THEMES, type ThemeId } from '../../theme/vocabulary';
import { useBack } from '../plans/PlanPage';
import { WrapPlayer } from './WrapPlayer';

export function WrapScreen() {
  const { which } = useParams();
  const [q] = useSearchParams();
  const own = useThemeStore((s) => s.theme);
  if (which === 'example') {
    const world = THEMES.includes(q.get('world') as ThemeId) ? (q.get('world') as ThemeId) : own;
    return <Example world={world} from={q.get('at')} />;
  }
  const year = Number(which);
  const last = wrapYear(now().getTime());
  if (!last || !(year >= RULES.wrap.firstYear && year <= last)) return <Navigate to="/me/year" replace />;
  return <Mine year={year} world={own} />;
}

function Example({ world, from }: { world: ThemeId; from: string | null }) {
  const close = useBack('/me/year');
  const [wish, setWish] = useState<WrapWish>();
  const hidden = useHidden();
  const y = useMemo(() => (hidden ? onlyMineYear(exampleYear(world)) : exampleYear(world)), [world, hidden]);
  return <WrapPlayer y={y} example from={from} onClose={close} wish={wish} onWish={setWish} />;
}

/** Where he stopped, on this device. After the last picture it begins again. */
const PLACE = 'wrap-place';
const placeOf = (year: number): string | null => {
  try {
    const p = JSON.parse(localStorage.getItem(PLACE) ?? 'null') as { year: number; card: string } | null;
    return p?.year === year ? p.card : null;
  } catch {
    return null;
  }
};
function Mine({ year, world }: { year: number; world: ThemeId }) {
  const close = useBack('/me/year');
  const note = useWrapNote(year);
  // Counted once: it doesn't change under his fingers.
  const [y, setY] = useState<Year | null>(null);
  useEffect(() => {
    let gone = false;
    void readYear(year, world).then((r) => !gone && setY(r));
    void noteWrap(year, { opened: now().toISOString() });
    return () => {
      gone = true;
    };
  }, [year]); // eslint-disable-line react-hooks/exhaustive-deps
  const [from] = useState(() => placeOf(year));
  const onPlace = useCallback((card: string) => (card === 'keep' ? localStorage.removeItem(PLACE) : localStorage.setItem(PLACE, JSON.stringify({ year, card }))), [year]);
  const hidden = useHidden();
  const shown = useMemo(() => y && (hidden ? onlyMineYear(y) : y), [y, hidden]);
  if (!shown) return null;
  return <WrapPlayer y={shown} from={from} onPlace={onPlace} onClose={close} wish={note?.more} onWish={(more) => void noteWrap(year, { more })} />;
}
