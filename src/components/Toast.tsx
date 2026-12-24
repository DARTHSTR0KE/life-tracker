import { useEffect, useMemo } from 'react';
import { useFeedback } from '../app/feedback';
import { Face } from '../characters/Person';
import { momentLines, pickLine } from '../content/messages';
import { TOAST_MS } from '../rules/moments';
import { money, useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { Heading } from './kit';
import ui from './ui.module.css';
import css from './Overlays.module.css';

const signed = (n: number, words: string) => `${n > 0 ? '+' : '−'}${words}`;

/**
 * What just happened, in one small card: Ro, a line, the reward and Undo. It closes itself; tap to
 * close it sooner.
 */
export function Toast() {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const { toast, scene, dismissToast, dismissScene } = useFeedback();
  const id = scene?.id ?? toast?.id;
  const close = () => {
    dismissScene();
    dismissToast();
  };
  useEffect(() => {
    if (id === undefined) return;
    const t = setTimeout(close, TOAST_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const line = useMemo(() => {
    if (!scene) return '';
    return pickLine(momentLines(theme, scene.kind), [], { ...scene.vars, task: scene.vars.task ?? '' }, () => (scene.id % 7) / 7)?.line ?? '';
  }, [scene, theme]);
  if (!toast && !scene) return null;

  const xp = Number(scene?.vars.xp ?? toast?.xp) || 0;
  const pts = Number(scene?.vars.pts ?? toast?.pts) || 0;
  const reward = [pts ? signed(pts, money(v, Math.abs(pts))) : '', xp ? signed(xp, `${Math.abs(xp)} XP`) : ''].filter(Boolean).join(', ');
  const habit = scene?.kind === 'habit_done' ? (v.habitShort[scene.vars.habit as keyof typeof v.habitShort] ?? '') : '';
  const title = habit ? fill(v.moments.habitDone, { x: habit }) : line || toast?.text || (xp || pts ? reward : 'Saved');
  const sub = [
    title === reward ? '' : reward,
    habit ? fill(v.moments.ofFour, { n: scene!.vars.count }) : '',
    scene?.vars.t ? fill(v.moments.timeSpent, { t: scene.vars.t }) : '',
    scene?.vars.next ? fill(v.moments.whatsNext, { x: scene.vars.next }) : '',
  ].filter(Boolean);
  const undo = scene?.undo ?? toast?.undo;
  return (
    <section className={css.toast} role="status" key={id} onClick={close}>
      <Face mood={xp > 0 || pts > 0 ? (scene ? 'star' : 'happy') : 'open'} size={48} />
      <span className={css.toastText}>
        <Heading as="p" className={css.toastTitle}>
          {title}
        </Heading>
        {sub.length > 0 && <span className={ui.faint}>{sub.join('. ')}</span>}
      </span>
      {undo && (
        <button
          type="button"
          className={css.undo}
          onClick={(e) => {
            e.stopPropagation();
            close();
            void undo();
          }}
        >
          {v.moments.undo}
        </button>
      )}
    </section>
  );
}
