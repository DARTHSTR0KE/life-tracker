import { useEffect, useMemo, useRef } from 'react';
import { useFeedback } from '../app/feedback';
import { CAST } from '../characters/cast';
import { momentLines, pickLine } from '../content/messages';
import { AUTO_CLOSE_MS, MOMENT_POSE } from '../rules/moments';
import { money, useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { Character } from './Character';
import styles from './MomentScene.module.css';

const CONFETTI = 14;

/**
 * Character moments that pop over any screen (Phase 4c): the habit celebration sheet, the
 * "task cleared" slide-up and the pages card. Tap anywhere outside the buttons to skip.
 */
export function MomentScene() {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const scene = useFeedback((s) => s.scene);
  const dismiss = useFeedback((s) => s.dismissScene);
  const dismissToast = useFeedback((s) => s.dismissToast);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!scene) return;
    const ms = AUTO_CLOSE_MS[scene.kind];
    const id = ms ? setTimeout(dismiss, ms) : undefined;
    return () => clearTimeout(id);
  }, [scene, dismiss]);

  // The celebration carries its own Undo, so the reward toast steps aside.
  useEffect(() => {
    if (scene?.undo) dismissToast();
  }, [scene, dismissToast]);

  const line = useMemo(() => {
    if (!scene) return '';
    const p = pickLine(momentLines(theme, scene.kind), [], { ...scene.vars, task: scene.vars.task ?? '' }, () => (scene.id % 7) / 7);
    return p?.line ?? '';
  }, [scene, theme]);

  if (!scene || !['habit_done', 'task_cleared', 'pages'].includes(scene.kind)) return null;
  const who = CAST[theme].companion;
  const { pose, prop } = MOMENT_POSE[scene.kind];
  const pts = Number(scene.vars.pts) || 0;
  const xp = Number(scene.vars.xp) || 0;
  const reward = [pts ? `+${money(v, pts)}` : '', xp ? `+${xp} XP` : ''].filter(Boolean).join(' · ');
  const undo = scene.undo
    ? async () => {
        const u = scene.undo!;
        dismiss();
        await u();
      }
    : undefined;

  if (scene.kind === 'habit_done') {
    const habit = v.habitShort[scene.vars.habit as keyof typeof v.habitShort] ?? String(scene.vars.habit);
    return (
      <div className={styles.backdrop} onClick={dismiss}>
        <section className={styles.sheet} role="dialog" aria-modal="false" aria-label={fill(v.moments.habitDone, { x: habit })} onClick={(e) => e.stopPropagation()}>
          <div className={styles.stage}>
            <span className={styles.confetti} aria-hidden>
              {Array.from({ length: CONFETTI }, (_, i) => (
                <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%`, animationDelay: `${(i % 5) * 0.12}s` }} />
              ))}
            </span>
            <Character id={who} pose={pose} size={200} />
          </div>
          <h2 className={styles.title}>{fill(v.moments.habitDone, { x: habit })}</h2>
          <p className={styles.sub}>{[reward, fill(v.moments.ofFour, { n: scene.vars.count })].filter(Boolean).join(' · ')}</p>
          <div className={styles.actions}>
            <button ref={primary} type="button" className={styles.primary} onClick={dismiss}>
              {v.moments.nice}
            </button>
            {undo && (
              <button type="button" className={styles.secondary} onClick={undo}>
                {v.moments.undo}
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  if (scene.kind === 'task_cleared') {
    const body = [scene.vars.t ? `${scene.vars.task}, ${fill(v.moments.timeSpent, { t: scene.vars.t })}.` : line, reward].filter(Boolean).join(' ');
    return (
      <section className={styles.card} role="status" aria-label={`${v.moments.taskCleared}. ${body}`} onClick={dismiss}>
        <span className={styles.cardChar}>
          <Character id={who} pose={pose} size={110} />
        </span>
        <span className={styles.cardText}>
          <span className={styles.cardTitle}>{v.moments.taskCleared}</span>
          <span className={styles.cardBody}>{body}</span>
          {scene.vars.next && <span className={styles.cardNext}>{fill(v.moments.whatsNext, { x: scene.vars.next })}</span>}
        </span>
      </section>
    );
  }

  // pages
  return (
    <section className={`${styles.card} ${styles.pages}`} role="status" aria-label={`${line} ${reward}`} onClick={dismiss}>
      <span className={styles.cardChar}>
        <Character id={who} pose={pose} prop={prop} size={120} />
      </span>
      <span className={styles.cardText}>
        <span className={styles.bubble}>{line}</span>
        {reward && <span className={styles.badge}>{reward}</span>}
        {undo && (
          <button
            type="button"
            className={styles.secondary}
            onClick={(e) => {
              e.stopPropagation();
              void undo();
            }}
          >
            {v.moments.undo}
          </button>
        )}
      </span>
    </section>
  );
}
