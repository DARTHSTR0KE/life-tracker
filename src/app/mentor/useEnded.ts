import { useEffect, useState } from 'react';
import type { FocusSession } from '../../data/db';
import { endedMsLeft } from '../../rules/panel';

/** True once the clock has run out. */
export function useEnded(f: Pick<FocusSession, 'started_at' | 'planned_min'> | null): boolean {
  const left = f ? endedMsLeft(f.started_at, f.planned_min, Date.now()) : 1;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!f || left <= 0) return;
    const id = setTimeout(() => tick((n) => n + 1), Math.min(left + 50, 2 ** 31 - 1));
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f?.started_at, f?.planned_min]);
  return !!f && left <= 0;
}
