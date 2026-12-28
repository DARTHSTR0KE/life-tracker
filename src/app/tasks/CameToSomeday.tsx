// Someday says once what came to it by itself (docs/FEATURE-ROUND-4.md § 3).
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { TextLink } from '../../components/kit';
import { NOTHING } from '../../data/outcome';
import { bringBack, tuckedLately, tuckSeen } from '../../data/tuckRepo';
import { count } from '../../rules/words';
import { useFeedback } from '../feedback';
import css from './tasks.module.css';

export function CameToSomeday() {
  const got = useLiveQuery(tuckedLately);
  const report = useFeedback((s) => s.report);
  // Once: it stays while he looks at the list, and is not there the next time.
  const [n, setN] = useState(0);
  const fresh = !!got?.fresh;
  useEffect(() => {
    if (!fresh) return;
    setN(got!.ids.length);
    void tuckSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh]);
  if (!n) return null;
  return (
    <p className={css.came} role="status">
      {n} came here this week.
      <TextLink
        onClick={async () => {
          setN(0);
          report(NOTHING, { undo: await bringBack(), text: `${count(n, 'thing is', 'things are')} on today’s list` });
        }}
      >
        {n === 1 ? 'Bring it back' : 'Bring them back'}
      </TextLink>
    </p>
  );
}
