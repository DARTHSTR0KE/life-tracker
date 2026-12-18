import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { QuadrantPicker } from '../components/QuadrantPicker';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { db } from '../data/db';
import { useTasks, useTodayKey } from '../data/hooks';
import { addTask, BoxFullError, boxHasRoom, completeTask, parkTask } from '../data/tasksRepo';
import { addDays } from '../rules/day';
import { RULES, type Quadrant } from '../rules/config';
import { BOX_DISPLAY_ORDER, openInBox, sortBoxTasks, type TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import s from './newTask.module.css';

type When = 'today' | 'tomorrow' | 'pick' | 'none';

export function NewTaskScreen() {
  const v = useVocab();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const noteId = params.get('note');
  const note = useLiveQuery(() => (noteId ? db.brain_dump.get(noteId) : undefined), [noteId]);
  const today = useTodayKey();
  const tasks = useTasks();
  const report = useFeedback((st) => st.report);

  const [title, setTitle] = useState('');
  const [list, setList] = useState<TaskList>(params.get('list') === 'personal' ? 'personal' : 'work');
  const [quadrant, setQuadrant] = useState<Quadrant | null>(null);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [steps, setSteps] = useState<string[]>(['']);
  const [when, setWhen] = useState<When>('today');
  const [picked, setPicked] = useState(addDays(today, 2));
  const [capOpen, setCapOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (note && !title) setTitle(note.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);
  useEffect(() => titleRef.current?.focus(), []);

  const due = when === 'today' ? today : when === 'tomorrow' ? addDays(today, 1) : when === 'pick' ? picked : null;
  const boxName = quadrant ? v.boxes[quadrant - 1] : '';
  const fullTasks = quadrant ? sortBoxTasks(openInBox(tasks, list, quadrant).map((t) => ({ ...t, completed_day: null }))) : [];

  const save = async (box: Quadrant | null = quadrant) => {
    setError(null);
    if (!title.trim()) return setError('Give it a short title first.');
    if (!box) return setError('Pick a box — it decides the points and where it sits.');
    if (!(await boxHasRoom(list, box))) return setCapOpen(true);
    try {
      await addTask({ title, list, quadrant: box, estimate_min: estimate, due_date: due, steps, fromNoteId: noteId ?? undefined });
      navigate('/tasks');
    } catch (e) {
      if (e instanceof BoxFullError) setCapOpen(true);
      else throw e;
    }
  };

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>{v.newTask}</h1>
        <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => navigate(-1)}>
          {v.cancel}
        </button>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className={ui.label} htmlFor="task-title">
          What is it?
        </label>
        <input id="task-title" ref={titleRef} className={ui.input} value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        <div style={{ marginTop: 10 }}>
          <Segmented
            label="List"
            value={list}
            onChange={setList}
            options={[
              { value: 'work', label: 'Work' },
              { value: 'personal', label: 'Personal' },
            ]}
          />
        </div>

        <span className={ui.label}>Which box does it go in?</span>
        <QuadrantPicker value={quadrant} onChange={setQuadrant} />
        <p className={ui.faint}>Not sure? Ask yourself: does it matter in a week? Does it need doing today?</p>

        <span className={ui.label}>How long, roughly?</span>
        <div className={ui.chips} role="radiogroup" aria-label="Estimate">
          {RULES.tasks.estimates.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={estimate === m}
              className={estimate === m ? `${ui.chip} ${ui.chipOn}` : ui.chip}
              onClick={() => setEstimate(estimate === m ? null : m)}
            >
              {m === 60 ? '1 h+' : `${m} m`}
            </button>
          ))}
        </div>

        <span className={ui.label}>
          {v.breakItUp} · {v.firstStepHint}
        </span>
        <div className={ui.stack}>
          {steps.map((st, i) => (
            <div key={i} className={ui.row}>
              <span className={s.stepNo}>{String(i + 1).padStart(2, '0')}</span>
              <input
                className={ui.input}
                value={st}
                placeholder={i === 0 ? 'e.g. Open the doc' : ''}
                aria-label={`Step ${i + 1}`}
                onChange={(e) => setSteps(steps.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {steps.length > 1 && (
                <button type="button" className={`${ui.btn} ${ui.ghost}`} aria-label={`Remove step ${i + 1}`} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
                  <X size={16} aria-hidden />
                </button>
              )}
            </div>
          ))}
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setSteps([...steps, ''])}>
            <Plus size={16} aria-hidden /> {v.addStep}
          </button>
        </div>

        <span className={ui.label}>When</span>
        <Segmented
          label="When"
          value={when}
          onChange={setWhen}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'tomorrow', label: 'Tomorrow' },
            { value: 'pick', label: 'Pick a day' },
            { value: 'none', label: 'Someday' },
          ]}
        />
        {when === 'pick' && (
          <input type="date" className={ui.input} style={{ marginTop: 10 }} value={picked} min={today} onChange={(e) => setPicked(e.target.value)} aria-label="Due date" />
        )}

        {error && <p className={ui.error}>{error}</p>}
        <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block} ${s.save}`}>
          {quadrant ? fill(v.saveTask, { box: boxName }) : v.newTask}
        </button>
      </form>

      <Sheet open={capOpen} title={fill(v.boxFull, { box: boxName })} onClose={() => setCapOpen(false)}>
        <p className={ui.muted}>
          {boxName} holds {RULES.tasks.capPerBox} at a time so it stays doable. Finish one, park one, or pick another box. Notes in the{' '}
          {v.brainDump.toLowerCase()} are never limited.
        </p>
        <ul className={s.capList}>
          {fullTasks.map((t) => (
            <li key={t.id} className={ui.listRow}>
              <span className={s.capTitle}>{t.title}</span>
              <span className={ui.row}>
                <button
                  type="button"
                  className={ui.chip}
                  onClick={async () => report(await completeTask(t.id), { vars: { task: t.title } })}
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
            {BOX_DISPLAY_ORDER.map((q) =>
              q === quadrant ? (
                <span key={q} className={s.otherBoxSelf} aria-hidden>
                  {v.boxes[q - 1]}
                </span>
              ) : (
                <button
                  key={q}
                  type="button"
                  className={ui.chip}
                  disabled={openInBox(tasks, list, q).length >= RULES.tasks.capPerBox}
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
    </div>
  );
}
