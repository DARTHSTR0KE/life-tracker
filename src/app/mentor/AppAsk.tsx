// The mentor's card inside the app (docs/FEATURE-ROUND-4.md § 7, § 8, § 9): on the laptop's Today in
// place of the Now card, on its other pages at the lower right, on the phone a sheet over Today.
import type { MouseEvent } from 'react';
import { cx } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { secretAt } from '../../scenes/SecretLayer';
import { useWide } from '../../theme/useWide';
import { AskCard } from './AskCard';
import css from './ask.module.css';
import { changeTalk, closeTalk, openTalk, useTalkState } from './talk';
import { useAnswers } from './useAnswers';
import { useMentor, type Mentor } from './useMentor';
import { useQuestion, type Question } from './useQuestion';

/** What stands in the app now. On the phone only his own clock and what he wanted back, unless he allows more. */
export function useAppQuestion(m: Mentor): Question | null {
  const wide = useWide();
  const { asks } = m.d.settings;
  return useQuestion(m, 'main', { ask: !wide || asks.laptop, quiet: wide || asks.phone, show: true }).card;
}

/** Today on the laptop, in the middle under him. */
export const AskHere = ({ m, q }: { m: Mentor; q: Question }) => <AskCard m={m} q={q} where="main" className={cx(ui.glass, ui.solid, css.paper)} />;

/** On the laptop's other pages. The clock, the morning and the evening ask by themselves. */
const OWN = /^\/(focus|plan|why|fits|goodnight|evening)(\/|$)|^\/$/;
export const AskCorner = ({ path }: { path: string }) => (OWN.test(path) ? null : <Corner />);
function Corner() {
  const m = useMentor();
  const q = useAppQuestion(m);
  return q && <AskCard m={m} q={q} where="main" className={cx(ui.glass, ui.solid, css.paper, css.corner)} />;
}

/** The phone's Today. Waved away, his clock asks again in five minutes, and the rest when he comes back. */
export function AskSheet({ m }: { m: Mentor }) {
  const q = useAppQuestion(m);
  const a = useAnswers(m, 'main');
  const away = useTalkState((s) => s.away);
  if (!q || (away === q.key && !useTalkState.getState().view)) return null;
  const close = () => {
    if (useTalkState.getState().view) return closeTalk();
    if (q.kind === 'round') return void a.later();
    changeTalk(q.kind === 'hour' ? { kept: Number(q.key.split(' ')[1]) } : { away: q.key });
  };
  return (
    <Sheet open bare title="Your mentor" onClose={close}>
      <AskCard m={m} q={q} where="main" />
    </Sheet>
  );
}

/** He himself in the picture: a tap calls the mentor. A little secret under the finger wins. */
export function CallRo({ m, className }: { m: Mentor; className?: string }) {
  const id = m.d.focus?.task_id ?? m.lead([]).one?.id ?? null;
  const call = (e: MouseEvent) => {
    if (e.detail && secretAt(e.clientX, e.clientY)) return;
    openTalk('call', 'main', { id });
  };
  return <button type="button" data-ro className={cx(css.ro, className)} onClick={call} aria-label="Call the mentor" />;
}
