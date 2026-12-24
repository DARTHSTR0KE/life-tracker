import { useCallback, useEffect, useState } from 'react';
import * as rooms from '../scenes/rooms';
import { ScenePlayer } from '../scenes/ScenePlayer';
import { useThemeStore } from '../theme/themeStore';
import { tapSecret } from './WorldScene';
import a from './add.module.css';

/** A quick answer would take the lasers away before you see them. */
const AT_LEAST_MS = 2500;

/** "Searching…" while a lookup runs; in First Light, with the laser hallway above it. */
export function Searching({ on, children }: { on: boolean; children: string }) {
  const lasers = useThemeStore((s) => s.theme) === 'firstlight';
  const [linger, setLinger] = useState(false);
  useEffect(() => {
    if (on) setLinger(true);
  }, [on]);
  useEffect(() => {
    if (!linger) return;
    const id = setTimeout(() => setLinger(false), AT_LEAST_MS);
    return () => clearTimeout(id);
  }, [linger]);
  const draw = useCallback((w: number) => rooms.laserHall(w), []);
  return (
    <>
      {lasers && (on || linger) && (
        <button type="button" className={a.lasers} onClick={() => void tapSecret('laser_hallway')} aria-label="Ro slides under the lasers">
          <ScenePlayer draw={draw} viewH={200} top={0} />
        </button>
      )}
      {on && <p className={a.note}>{children}</p>}
    </>
  );
}
