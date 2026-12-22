import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BOXES_BY_TIME, BoxPicker } from '../components/BoxPicker';
import { Btn } from '../components/kit';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import { StepsEditor, type EditableStep } from '../components/StepsEditor';
import ui from '../components/ui.module.css';
import { db } from '../data/db';
import { useTasks, useTodayKey } from '../data/hooks';
import { addTask, BoxFullError, boxHasRoom, completeTask, parkTask } from '../data/tasksRepo';
import { addDays } from '../rules/day';
import { RULES, type Quadrant } from '../rules/config';
import { openInBox, sortBoxTasks, type TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { celebrateTask } from './moments';
import s from './newTask.module.css';

type When = 'today' | 'tomorrow' | 'pick' | 'none';
let draftSeq = 0;

const LIST_KEY = 'lt-last-list';
/** Work or Personal, as you chose last time. */
export function lastList(): TaskList {
  try {
    return localStorage.getItem(LIST_KEY) === 'personal' ? 'personal' : 'work';
  } catch {
    return 'work';
  }
}
export function rememberList(list: TaskList): void {
  try {
    localStorage.setItem(LIST_KEY, list);
  } catch {
    /* fine: it starts on Work */
  }
}

/** A task or a plan, at the top of the + sheet. */
export const WhatToAdd = ({ value, onChange }: { value: 'task' | 'plan'; onChange: () => void }) => (
  <div className={s.whatToAdd}>
    <Segmented
      label="What to add"
      value={value}
      onChange={(v) => v !== value && onChange()}
      options={[
        { value: 'task', label: 'Task' },
        { value: 'plan', label: 'Plan or trip' },
      ]}
    />
  </div>
);

/** A new task with everything: which box, how long, when, and its steps. */
export function NewTaskSheet({ onClose, noteId, startList, startBox, startTitle, onPlan }: { onClose: (box: Quadrant | null) => void; noteId?: string | null; startList?: TaskList; startBox?: Quadrant; startTitle?: string; /** Shows the switch to a plan; gets what was typed. */ onPlan?: (title: string) => void }) {
  const v = useVocab();
  const note = useLiveQuery(() => (noteId ? db.brain_dump.get(noteId) : undefined), [noteId]);
  const today = useTodayKey();
  const tasks = useTasks();
  const report = useFeedback((st) => st.report);

  const [title, setTitle] = useState(startTitle ?? '');
  const [list, setList] = useState<TaskList>(startList ?? lastList());
  const [quadrant, setQuadrant] = useState<Quadrant | null>(startBox ?? null);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [steps, setSteps] = useState<EditableStep[]>([]);
  const [day, setWhen] = useState<When | null>(null);
  const [picked, setPicked] = useState(addDays(today, 2));
  const [time, setTime] = useState('');
  const [capOpen, setCapOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (note && !title) setTitle(note.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);
  useEffect(() => titleRef.current?.focus(), []);

  const close = (box: Quadrant | null = null) => onClose(box);
  // This week and Someday have no day unless you pick one.
  const when: When = day ?? (quadrant === 2 || quadrant === 4 ? 'none' : 'today');
  const due = when === 'today' ? today : when === 'tomorrow' ? addDays(today, 1) : when === 'pick' ? picked : null;
  const boxName = quadrant ? v.boxes[quadrant - 1] : '';
  const inBox = (q: Quadrant) => openInBox(tasks, list, q).length;
  const fullTasks = quadrant ? sortBoxTasks(openInBox(tasks, list, quadrant).map((t) => ({ ...t, completed_day: null }))) : [];

  const save = async (box: Quadrant | null = quadrant) => {
    setError(null);
    if (!title.trim()) return setError('Give it a short title first.');
    if (!box) return setError('Say when it is for. That decides the points.');
    if (!(await boxHasRoom(list, box))) return setCapOpen(true);
    try {
      await addTask({ title, plan_day: time && due ? due : null, plan_time: time && due ? time : null, list, quadrant: box, estimate_min: estimate, due_date: due, steps, fromNoteId: noteId ?? undefined });
      rememberList(list);
      close(box);
    } catch (e) {
      if (e instanceof BoxFullError) setCapOpen(true);
      else throw e;
    }
  };

  return (
    <Sheet open variant="tall" title={v.newTask} onClose={() => close()} closeLabel={v.cancel}>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {onPlan && <WhatToAdd value="task" onChange={() => onPlan(title)} />}
        <label className={s.fieldLabel} htmlFor="task-title">
          {v.taskTitleLabel}
        </label>
        <input id="task-title" ref={titleRef} className={s.title} value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        <Segmented
          label="Work or personal"
          value={list}
          onChange={setList}
          options={[
            { value: 'work', label: 'Work' },
            { value: 'personal', label: 'Personal' },
          ]}
        />

        <span className={s.fieldLabel}>Where does it go?</span>
        <BoxPicker label="Where does it go?" value={quadrant} onChange={setQuadrant} detail={(q) => `${inBox(q)} of ${RULES.tasks.capPerBox}, +${RULES.tasks.byQuadrant[q].pts}`} />
        <p className={s.hint}>Matters: worth it even if nothing else gets done. Quick: over in minutes.</p>

        <span className={s.fieldLabel}>Rough time</span>
        <div className={s.chips} role="radiogroup" aria-label="Rough time">
          {RULES.tasks.estimates.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={estimate === m}
              className={estimate === m ? `${ui.chip} ${ui.chipOn}` : ui.chip}
              onClick={() => setEstimate(estimate === m ? null : m)}
            >
              {m === 60 ? '60+ min' : `${m} min`}
            </button>
          ))}
        </div>

        <div className={s.steps}>
          <StepsEditor
            steps={steps}
            onAdd={(t) => setSteps([...steps, { id: `draft-${++draftSeq}`, title: t, est_min: null }])}
            onEdit={(id, patch) =>
              setSteps(
                patch.title !== undefined && !patch.title.trim()
                  ? steps.filter((x) => x.id !== id)
                  : steps.map((x) => (x.id === id ? { ...x, ...patch, title: (patch.title ?? x.title).trim() } : x)),
              )
            }
            onRemove={(id) => setSteps(steps.filter((x) => x.id !== id))}
            onReorder={(ids) => setSteps(ids.map((id) => steps.find((x) => x.id === id)!).filter(Boolean))}
          />
        </div>

        <span className={s.fieldLabel}>Which day?</span>
        <Segmented
          label="Which day?"
          fill={false}
          small
          value={when}
          onChange={setWhen}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'tomorrow', label: 'Tomorrow' },
            { value: 'pick', label: 'Pick a day' },
            { value: 'none', label: 'Any day' },
          ]}
        />
        {when === 'pick' && (
          <input type="date" className={ui.input} style={{ marginTop: 8 }} value={picked} min={today} onChange={(e) => setPicked(e.target.value)} aria-label="Which day" />
        )}
        {when !== 'none' && (
          <>
            <label className={s.fieldLabel} htmlFor="task-time">
              At a time? It joins the route
            </label>
            <input id="task-time" type="time" className={ui.input} value={time} onChange={(e) => setTime(e.target.value)} />
          </>
        )}

        {error && <p className={ui.error}>{error}</p>}
        <span className={s.spacer} />
        <Btn type="submit" block size="lg" className={s.save}>
          {quadrant ? fill(v.saveTask, { box: boxName }) : v.newTask}
        </Btn>
      </form>

      <Sheet open={capOpen} title={fill(v.boxFull, { box: boxName })} onClose={() => setCapOpen(false)}>
        <p className={ui.muted}>
          {boxName} holds {RULES.tasks.capPerBox} at a time so it stays doable. Finish one, park one, or pick another.
        </p>
        <ul className={s.capList}>
          {fullTasks.map((t) => (
            <li key={t.id} className={ui.listRow}>
              <span className={s.capTitle}>{t.title}</span>
              <span className={ui.row}>
                <button type="button" className={ui.chip} onClick={async () => {
                  const out = await completeTask(t.id);
                  report(out, { vars: { task: t.title } });
                  void celebrateTask(t.id, t.title, out);
                }}>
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
          <button
            type="button"
            className={`${ui.btn} ${ui.primary}`}
            disabled={fullTasks.length >= RULES.tasks.capPerBox}
            onClick={() => {
              setCapOpen(false);
              void save();
            }}
          >
            {fill(v.saveTask, { box: boxName })}
          </button>
          <span className={ui.label}>Or put it in another box</span>
          <div className={s.otherBoxes}>
            {BOXES_BY_TIME.map((q) =>
              q === quadrant ? (
                <span key={q} className={s.otherBoxSelf} aria-hidden>
                  {v.boxes[q - 1]}
                </span>
              ) : (
                <button
                  key={q}
                  type="button"
                  className={ui.chip}
                  disabled={inBox(q) >= RULES.tasks.capPerBox}
                  onClick={() => {
                    setCapOpen(false);
                    setQuadrant(q);
                    void save(q);
                  }}
                >
                  {v.boxes[q - 1]}
                </button>
              ),
            )}
          </div>
        </div>
      </Sheet>
    </Sheet>
  );
}

