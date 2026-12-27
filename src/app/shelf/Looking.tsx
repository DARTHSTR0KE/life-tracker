// "Looking it up…" In First Light there are lasers over it, and he goes under them: a little secret.
import { useEffect, useState } from 'react';
import { useSettings } from '../../data/hooks';
import { art, worldArt } from '../../scenes/pictures';
import { useThemeStore } from '../../theme/themeStore';
import { tapSecret } from '../useSecretsOut';
import css from './shelf.module.css';

/** A quick answer would take the lasers away before he sees them. */
const AT_LEAST_MS = 2500;

export function Looking({ on }: { on: boolean }) {
  const { secrets } = useSettings();
  const lasers = useThemeStore((s) => s.theme) === 'firstlight' && secrets;
  const [linger, setLinger] = useState(false);
  useEffect(() => {
    if (on) setLinger(true);
  }, [on]);
  useEffect(() => {
    if (!linger) return;
    const id = setTimeout(() => setLinger(false), AT_LEAST_MS);
    return () => clearTimeout(id);
  }, [linger]);
  return (
    <>
      {on && <p className={css.quiet}>Looking it up…</p>}
      {lasers && (on || linger) && (
        <button type="button" className={css.lasers} onClick={() => void tapSecret('laser_hallway')} aria-label="Ro goes under the lasers">
          <img src={art('ui/secret-lasers.webp')} alt="" />
          <img src={worldArt('head', 'firstlight', '-ro')} alt="" />
        </button>
      )}
    </>
  );
}
