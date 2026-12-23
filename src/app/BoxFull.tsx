import { create } from 'zustand';
import { BOXES_BY_TIME } from '../components/BoxPicker';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { useTasks, useTodayKey } from '../data/hooks';
import { completeTask, parkTask } from '../data/tasksRepo';
import { RULES, type Quadrant } from '../rules/config';
import { openInBox, sortBoxTasks, type TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { celebrateTask } from './moments';
import s from './newTask.module.css';

interface Ask {
  list: TaskList;
  quadrant: Quadrant;
  /** Once there is room, or in another box. */
  go: (box: Quadrant) => void;
}
/** Asked over any screen, when a task from before finds its box full. */
export const useBoxFull = create<{ ask: Ask | null; show: (a: Ask) => void; hide: () => void }>()((set) => ({
  ask: null,
  show: (ask) => set({ ask }),
  hide: () => set({ ask: null }),
}));

export function BoxFullAsk() {
  const { ask, hide } = useBoxFull();
  return ask && <BoxFullSheet {...ask} word="Put it here" onClose={hide} />;
}

/** The usual question: finish one, park one, or pick another box. */
export function BoxFullSheet({ list, quadrant, go, word, onClose }: Ask & { word: string; onClose: () => void }) {
  const v = useVocab();
  const tasks = useTasks();
  const today = useTodayKey();
  const report = useFeedback((st) => st.report);
  const boxName = v.boxes[quadrant - 1];
  const inBox = (q: Quadrant) => openInBox(tasks, list, q, today);
  const full = sortBoxTasks(inBox(quadrant).map((t) => ({ ...t, completed_day: null })));
  const pick = (q: Quadrant) => {
    onClose();
    go(q);
  };
  return (
    <Sheet open title={fill(v.boxFull, { box: boxName })} onClose={onClose}>
      <p className={ui.muted}>
        {boxName} holds {RULES.tasks.capPerBox} at a time so it stays doable. Finish one, park one, or pick another.
      </p>
      <ul className={s.capList}>
        {full.map((t) => (
          <li key={t.id} className={ui.listRow}>
            <span className={s.capTitle}>{t.title}</span>
            <span className={ui.row}>
              <button
                type="button"
                className={ui.chip}
                onClick={async () => {
                  const out = await completeTask(t.id);
                  report(out, { vars: { task: t.title } });
                  void celebrateTask(t.id, t.title, out);
                }}
              >
                {v.done}
              </button>
              <button type="button" className={ui.chip} onClick={() => parkTask(t.id)}>
                Park
              </button>
            </span>
          </li>
        ))}
      </ul>
      <div className={ui.stack}>
        <button type="button" className={`${ui.btn} ${ui.primary}`} disabled={full.length >= RULES.tasks.capPerBox} onClick={() => pick(quadrant)}>
          {word}
        </button>
        <span className={ui.label}>Or put it in another box</span>
        <div className={s.otherBoxes}>
          {BOXES_BY_TIME.map((q) =>
            q === quadrant ? (
              <span key={q} className={s.otherBoxSelf} aria-hidden>
                {v.boxes[q - 1]}
              </span>
            ) : (
              <button key={q} type="button" className={ui.chip} disabled={inBox(q).length >= RULES.tasks.capPerBox} onClick={() => pick(q)}>
                {v.boxes[q - 1]}
              </button>
            ),
          )}
        </div>
      </div>
    </Sheet>
  );
}
