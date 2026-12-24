import ui from '../../components/ui.module.css';
import type { CalendarInfo } from '../../rules/calendar';
import css from './plans.module.css';

/** The calendar's own name, with its e-mail address under it. */
export const CalendarName = ({ c }: { c: Pick<CalendarInfo, 'name' | 'address'> }) => (
  <span className={css.calName}>
    <span className={ui.cut}>{c.name}</span>
    {c.address && <span className={ui.cut}>{c.address}</span>}
  </span>
);
