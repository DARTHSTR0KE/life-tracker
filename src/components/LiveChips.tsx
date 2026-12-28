import { Link, useLocation } from 'react-router-dom';
import { useActiveFocus, useNow, useSettings, useSpecialDays } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { ruleOf } from '../data/settings';
import { endedMsLeft, mmss } from '../rules/panel';
import { liveDay } from '../rules/scene';
import { cx } from './kit';
import { Icon } from './Icon';
import ui from './ui.module.css';
import css from './Overlays.module.css';

/** What is running while you look at something else: tap to go back to it. */
export function LiveChips() {
  const { pathname } = useLocation();
  const focus = useActiveFocus();
  const s = useSettings();
  const live = liveDay(useSpecialDays(), useNow(30_000), ruleOf(s), s.myDay);
  const hidden = useHidden();
  return (
    <div className={css.chips} data-under>
      {live && (
        <Link to={`/us/live/${live.id}`} className={cx(ui.btn, ui.primary, css.chip)}>
          <Icon name={live.kind === 'movie_night' ? 'film' : hidden ? 'today' : 'us'} size={18} />
          {live.kind === 'movie_night' ? hidden ? 'The film is on' : 'Movie night is on' : 'Your day out is on'}
        </Link>
      )}
      {/* Today and his day show it themselves. */}
      {focus && pathname !== '/' && pathname !== '/day' && (
        <Link to={`/focus/${focus.task_id ?? ''}`} className={cx(ui.btn, ui.primary, css.chip)} aria-label={`Focus on ${focus.title}`}>
          <Icon name="clock" size={18} />
          <span className={ui.cut}>{focus.title}</span>
          <TimeLeft startedAt={focus.started_at} plannedMin={focus.planned_min} />
        </Link>
      )}
    </div>
  );
}

/** "17:04", counting down; past zero it counts the extra time quietly. */
export function TimeLeft({ startedAt, plannedMin }: { startedAt: string; plannedMin: number }) {
  const now = useNow(1000);
  return <span className={ui.num}>{mmss(Math.max(0, endedMsLeft(startedAt, plannedMin, now)))}</span>;
}
