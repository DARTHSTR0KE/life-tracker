import { useEffect, useMemo } from 'react';
import { useFeedback } from '../app/feedback';
import { linesFor, pickLine } from '../content/messages';
import { TOAST_MS, UNDO_MS } from '../rules/moments';
import { worldArt } from '../scenes/pictures';
import { money, useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import css from './Overlays.module.css';

const signed = (n: number, words: string) => `${n > 0 ? '+' : '−'}${words}`;

/** What just happened: what it was, the mentor's line, the reward and Undo. It closes itself, later with an Undo on it. */
export function useJustNow(): { id: number; title: string; sub: string[]; undo: (() => void) | null; close: () => void } | null {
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
    const t = setTimeout(close, scene?.undo ?? toast?.undo ? UNDO_MS : TOAST_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const line = useMemo(() => {
    if (!scene) return '';
    return pickLine(linesFor(theme, scene.kind), scene.vars, (scene.id % 7) / 7);
  }, [scene, theme]);
  if (!toast && !scene) return null;

  const pts = Number(scene?.vars.pts ?? toast?.pts) || 0;
  const reward = pts ? signed(pts, money(v, Math.abs(pts))) : '';
  const x = scene?.kind === 'habit_done' ? v.habitShort[scene.vars.habit as keyof typeof v.habitShort] : scene?.kind === 'task_cleared' ? String(scene.vars.task ?? '') : '';
  // Plainly what it was; the mentor's line and the points go under it.
  const was = x ? fill(v.moments.done, { x }) : scene?.kind === 'pages' ? fill(v.moments.pages, { n: scene.vars.n }) : toast?.text;
  const title = was || reward || 'Saved';
  const sub = [scene?.kind === 'habit_done' ? fill(v.moments.ofFour, { n: scene.vars.count }) : '', was ? line : '', title === reward ? '' : reward].filter(Boolean);
  const undo = scene?.undo ?? toast?.undo;
  return {
    id: id!,
    title,
    sub: sub.map((x, i) => (i < sub.length - 1 && !/[.?]$/.test(x) ? `${x}.` : x)),
    close,
    undo: undo ? () => (close(), void undo()) : null,
  };
}

/** In one small card; tap to close it sooner. */
export function Toast() {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const just = useJustNow();
  if (!just) return null;
  const { id, title, sub, undo, close } = just;
  return (
    <section className={css.toast} role="status" key={id} onClick={close}>
      <img src={worldArt('mentor', theme, '-calm')} alt="" />
      <span className={css.toastText}>
        <span className={css.toastTitle}>{title}</span>
        {sub.length > 0 && <span>{sub.join(' ')}</span>}
      </span>
      {undo && (
        <button
          type="button"
          className={css.undo}
          onClick={(e) => {
            e.stopPropagation();
            undo();
          }}
        >
          {v.moments.undo}
        </button>
      )}
    </section>
  );
}
