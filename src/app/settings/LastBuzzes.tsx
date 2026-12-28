import { useEffect, useState } from 'react';
import { wasSo, whyOf } from '../../content/watchWords';
import { useHidden } from '../../data/onlyMine';
import { lastBuzzes, type LastBuzz } from '../../platform/watch';
import { at12 } from '../../rules/clock12';
import { Part } from './parts';
import css from './settings.module.css';

/** "3:00 pm, Call the bank: buzzed". Without its name while only his own things show: it was written before. */
export function buzzLine(b: LastBuzz, hidden: boolean): string {
  const why = whyOf(b.why);
  return `${at12(b.at)}${hidden ? '' : `, ${b.name}`}: ${why ? `${wasSo(why)}${b.phone ? ', the phone rang' : ''}` : 'buzzed'}`;
}

/** The last five, and what came of them (docs/FEATURE-ROUND-4.md § 12). They stay on this phone. */
export function LastBuzzes() {
  const [list, setList] = useState<LastBuzz[]>([]);
  const hidden = useHidden();
  useEffect(() => {
    const look = () => void (document.visibilityState === 'visible' && lastBuzzes().then(setList));
    look();
    const t = setInterval(look, 5_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  if (!list.length) return null;
  return (
    <Part title="The last five">
      <ul className={css.last} aria-label="The last five">
        {list.map((b, i) => (
          <li key={`${b.at} ${i}`}>{buzzLine(b, hidden)}</li>
        ))}
      </ul>
    </Part>
  );
}
