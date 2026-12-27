// The wrap on Today: it opens by itself once a year, and what he wished for stands under the date on 1 January.
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { wishLine } from '../../content/year';
import { useWrapNote, wrapWaiting } from '../../data/yearRepo';
import { syncNow } from '../../data/sync/syncStore';
import { RULES } from '../../rules/config';
import { WISHES } from '../../rules/year';
import { useThemeStore } from '../../theme/themeStore';

/** How long it asks his other devices whether he has seen it there. */
const ASK_MS = 3000;
const soon = () => new Promise<void>((go) => setTimeout(go, ASK_MS));

/** When he comes to Today, not while he looks at it. */
export function useWrapOpens(): void {
  const navigate = useNavigate();
  useEffect(() => {
    let gone = false;
    const look = async () => {
      const world = useThemeStore.getState().theme;
      if (document.visibilityState !== 'visible' || !(await wrapWaiting(world))) return;
      await Promise.race([syncNow().catch(() => undefined), soon()]);
      const year = await wrapWaiting(world);
      if (year && !gone) navigate(`/year/${year}`);
    };
    void look();
    const come = () => void look();
    document.addEventListener('visibilitychange', come);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', come);
    };
  }, [navigate]);
}

/** "A new year. You wanted more days out", on 1 January after he said so. */
export function useWishLine(day: string): string | null {
  const last = day.endsWith('-01-01') ? Number(day.slice(0, 4)) - 1 : 0;
  const more = useWrapNote(last >= RULES.wrap.firstYear ? last : null)?.more;
  const wish = WISHES.find((w) => w.id === more);
  return wish ? wishLine(wish.line) : null;
}
