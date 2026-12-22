import { Heading } from '../components/kit';
import ui from '../components/ui.module.css';
import { useNow } from '../data/hooks';
import { endedMsLeft, mmss } from '../rules/panel';
import { gauge } from '../scenes/dials';
import { useThemeStore } from '../theme/themeStore';
import css from './focus.module.css';

/** The timer: a speedometer, a web or a watch. Not running: the full time, waiting. */
export function Dial({ planned, startedAt, size }: { planned: number; startedAt: string | null; size: number }) {
  const theme = useThemeStore((s) => s.theme);
  const now = useNow(1000);
  const total = planned * 60_000;
  const left = startedAt ? endedMsLeft(startedAt, planned, now) : total;
  const f = startedAt ? Math.min(1, Math.max(0, 1 - left / total)) : 0;
  // The picture moves in steps of half a per cent, so it is not redrawn every second.
  const shown = Math.round(f * 200) / 200;
  return (
    <div className={css.dial} style={{ width: size, height: size }} role="timer" aria-label={left > 0 ? `${mmss(left)} left` : 'Time is up'}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden dangerouslySetInnerHTML={{ __html: gauge(theme, size, shown) }} />
      <span className={css.dialText} aria-hidden>
        <Heading as="span" className={css.clock}>
          <span style={{ fontSize: size * (theme === 'skyline' ? 0.165 : 0.2) }}>{left > 0 ? mmss(left) : 'Time'}</span>
        </Heading>
        <span className={ui.faint}>{left > 0 ? (startedAt ? 'left' : 'ready') : 'well spent'}</span>
      </span>
    </div>
  );
}
