import { create } from 'zustand';
import { Icon } from '../components/Icon';
import { cx } from '../components/kit';
import ui from '../components/ui.module.css';
import { useLastNight } from '../data/hooks';

const useChosen = create<{ night: string | null; choose: (night: string | null) => void }>()((set) => ({ night: null, choose: (night) => set({ night }) }));

/**
 * "Count for yesterday": between midnight and his sleep time a tick can still be for the day that
 * just ended. Off each night until he taps it, and only for the next tick.
 */
export function useForYesterday() {
  const night = useLastNight();
  const { night: chosen, choose } = useChosen();
  const on = night !== null && chosen === night;
  return {
    /** Yesterday's date while it can still change, else null. */
    night,
    on,
    toggle: () => choose(on ? null : night),
    /** After a tick: the next one is for today again. */
    used: () => choose(null),
  };
}

/** Nothing at all outside those hours. `plain`: as a word, for the small panel. */
export function ForYesterday({ className, plain }: { className?: string; plain?: boolean }) {
  const y = useForYesterday();
  if (!y.night) return null;
  if (plain)
    return (
      <button type="button" className={cx(ui.link, !y.on && ui.quiet, className)} aria-pressed={y.on} onClick={y.toggle}>
        {y.on && <Icon name="tick" size={16} weight={2.8} />}
        Count for yesterday
      </button>
    );
  return (
    <button type="button" className={cx(ui.chip, y.on && ui.chipOn, className)} aria-pressed={y.on} onClick={y.toggle}>
      Count for yesterday
    </button>
  );
}
