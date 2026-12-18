import { Gamepad2 } from 'lucide-react';
import { ScreenHeader } from '../components/ScreenHeader';
import { useVocab } from '../theme/themeStore';
import s from './screens.module.css';

/** Games keep their place in the nav; the "now playing" player arrives with game search (Phase 6). */
export function GamesScreen() {
  const v = useVocab();
  return (
    <>
      <ScreenHeader title={v.titles.games} />
      <div className={s.emptyPlayer}>
        <span className={s.emptyCover} aria-hidden>
          <Gamepad2 size={40} strokeWidth={1.4} />
        </span>
        <p className={s.muted}>Nothing playing yet. What you’re playing now and your backlog arrive here with game search.</p>
      </div>
    </>
  );
}
