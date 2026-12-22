import { Btn } from '../components/kit';
import { NOTHING } from '../data/outcome';
import { clearTheDay, unclearTheDay } from '../data/specialDaysRepo';
import { clearedTo, jobsDueOn } from '../rules/specialDays';
import { useFeedback } from './feedback';
import type { Day } from './useDay';

const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });

/** On a date day: move what was due today to the next day, in one tap. */
export function ClearDateDay({ d }: { d: Day }) {
  const report = useFeedback((s) => s.report);
  const n = jobsDueOn(d.tasks, d.day).length;
  if (!n) return null;
  return (
    <Btn
      ghost
      block
      size="mid"
      onClick={async () => {
        const moved = await clearTheDay(d.day);
        report(NOTHING, { undo: () => unclearTheDay(d.day, moved) });
      }}
    >
      Move {n} {n === 1 ? 'task' : 'tasks'} to {WEEKDAY.format(new Date(`${clearedTo(d.day)}T00:00:00Z`))}
    </Btn>
  );
}
