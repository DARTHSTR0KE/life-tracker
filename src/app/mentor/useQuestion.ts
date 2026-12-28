// What the mentor's card shows here, if anything. On the laptop there is always one place for it: the
// app when that is in front, else the pop-up (rules/popup.ts whereAsked). A question comes on the
// pop-up only after its ring has glowed, and never while he types (mayCome).
import { useEffect, useRef, useState } from 'react';
import { useFocusSessions, useSpecialDays } from '../../data/hooks';
import { noteAsk } from '../../data/mentorRepo';
import { breakOf } from '../../data/settings';
import { idleMs, isPulled, useFront } from '../../platform/desktop';
import { pausedUntil } from '../../platform/nudgeLog';
import { continuousFocusMin, focusRunStart } from '../../rules/panel';
import { mayCome, whereAsked, type Where } from '../../rules/popup';
import { movieNightPause } from '../../rules/specialDays';
import { LINE_OF, lineNumber } from './lines';
import { changeTalk, useTalkState, type TalkView } from './talk';
import { useAsking } from './useAsking';
import type { Mentor } from './useMentor';

export interface Question {
  kind: 'round' | 'hour' | 'held' | 'quiet' | TalkView;
  /** The task it is about. */
  id: string | null;
  /** The same as long as it is the same question. */
  key: string;
  /** For the mentor's line: what it is about, and the line another device said it with. */
  about?: string;
  line?: number | null;
  /** So long in one go, when that is long. */
  long: number | null;
}

/** `may`: this place shows questions at all now (his settings, the pop-up is hidden, a page of its own). */
export function useQuestion(m: Mentor, here: Where, may: { ask: boolean; /** Also by itself after a quiet hour, not only his own clock and what he wanted back. */ quiet: boolean; show: boolean }): { card: Question | null; glow: boolean } {
  const { d } = m;
  const t = d.now.getTime();
  const talk = useTalkState();
  const front = useFront();
  const sessions = useFocusSessions();
  const special = useSpecialDays();
  const { due, stands, note, wait, about, line } = useAsking(m, Math.max(pausedUntil() ?? 0, movieNightPause(special, t) ?? 0) || null);

  // He goes to the other window: what is open comes along.
  const was = useRef(front);
  useEffect(() => {
    if (was.current === front) return;
    was.current = front;
    if (useTalkState.getState().view) changeTalk({ at: front ? 'main' : 'panel' });
  }, [front]);

  const focus = d.focus?.task_id ? d.focus : null;
  const run = continuousFocusMin(sessions, d.now);
  const most = breakOf(d.settings);
  const long = most > 0 && run >= most ? run : null;
  const start = focus ? focusRunStart(sessions) : null;

  let q: Question | null = null;
  if (talk.view) q = { kind: talk.view, id: talk.id ?? (talk.view === 'call' ? (d.focus?.task_id ?? null) : null), key: `talk ${talk.view} ${talk.since}`, long: null };
  else if (stands) {
    const of = stands.why === 'round' ? `${focus?.id} ${focus?.planned_min} ${wait ?? ''}` : stands.why === 'held' ? m.held.find((x) => x.id === stands.id)?.hold_at : due ? 'new' : note.at;
    q = { kind: stands.why, id: stands.id, key: `${stands.why} ${stands.id ?? ''} ${of}`, about, line, long };
  } else if (focus && long !== null && start !== null && talk.kept !== start && d.settings.asks.on) q = { kind: 'hour', id: focus.task_id, key: `hour ${start}`, long };

  const mine = whereAsked(front, talk.view ? talk.at : null) === here;
  const wants = !!q && mine && may.show && (!!talk.view || (may.ask && (q!.kind !== 'quiet' || may.quiet || !due)));
  const come = wants && (!!talk.view || talk.seen === q!.key || (here === 'main' && front));
  // It waits here: the ring glows, then the card comes once he pauses.
  const key = q?.key ?? '';
  const asks = wants && !talk.view && talk.seen !== key;
  const [ready, setReady] = useState('');
  useEffect(() => {
    if (!asks || come) return;
    const since = Date.now();
    let on = true;
    const id = setInterval(() => void idleMs().then((idle) => {
      if (on && mayCome({ for: Date.now() - since, idle, busy: isPulled() || document.activeElement instanceof HTMLInputElement })) setReady(key);
    }), 500);
    return () => {
      on = false;
      clearInterval(id);
    };
  }, [asks, come, key]);
  const shown = come || (asks && ready === key);

  // Written down once, so that no other device and no other window asks the same.
  useEffect(() => {
    if (!shown || !asks || !q) return;
    const at = new Date();
    changeTalk({ seen: q.kind === 'quiet' && due ? `quiet  ${at.toISOString()}` : key });
    if (stands && due) void noteAsk(stands.why, stands.id, at, lineNumber(m.world, LINE_OF[stands.why], about, line));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, asks, key]);
  return { card: shown ? q : null, glow: asks && !shown };
}
