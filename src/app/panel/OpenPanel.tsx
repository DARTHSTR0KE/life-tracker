// The pop-up open, [85]: Ro where he is now, what is on with its buttons, what comes then, and a place
// to jot something down. A task with its steps, everything else for today and the note are cards over
// the same picture.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Fit } from '../../components/Fit';
import { Icon } from '../../components/Icon';
import { Btn, cx, IconBtn, TextLink } from '../../components/kit';
import { Toast } from '../../components/Toast';
import ui from '../../components/ui.module.css';
import { useBalances } from '../../data/hooks';
import { breakOf, clockOf, workOf } from '../../data/settings';
import { extendFocus, pinNow } from '../../data/tasksRepo';
import { hidePanelFor, openInMain, openStepsEditor, startPanelDrag } from '../../platform/desktop';
import { cleanCapture } from '../../rules/capture';
import { RULES } from '../../rules/config';
import type { DeckCard } from '../../rules/deck';
import { ACT_LABEL } from '../../rules/deck';
import { breakStatus, formatDuration, pinnedTask, switchChoices, workDay } from '../../rules/panel';
import { lengthLabel } from '../../rules/route';
import { orderedSteps } from '../../rules/steps';
import type { Picture } from '../../rules/scene';
import { ScenePlayer } from '../../scenes/ScenePlayer';
import { useThemeStore, useVocab } from '../../theme/themeStore';
import { fill } from '../../theme/vocabulary';
import { useForYesterday, ForYesterday } from '../ForYesterday';
import { HabitRow } from '../Habits';
import { TickRow } from '../mentor/parts';
import type { Mentor } from '../mentor/useMentor';
import { useAddLine } from '../useAddLine';
import type { AddTo } from '../../rules/addLine';
import type { PanelActions } from './usePanelActions';
import s from './panel.module.css';

export type PanelView = 'now' | 'task' | 'then' | 'jot';

export interface OpenProps {
  m: Mentor;
  act: PanelActions;
  card: DeckCard;
  then: string | null;
  picture: Picture;
  view: PanelView;
  go: (v: PanelView) => void;
  /** Minutes he has been at it in one go. */
  run: number;
  onSmall: () => void;
  /** The mentor's question, over everything. */
  children?: ReactNode;
}
export function OpenPanel({ m, act, card, then, picture, view, go, run, onSmall, children }: OpenProps) {
  // The task he opened, also when something else comes on meanwhile.
  const [task, setTask] = useState('');
  return (
    <main className={s.open} aria-label="Pop-up">
      <ScenePlayer name={picture} blur={view !== 'now'} className={s.picture} />
      <header className={s.top} onPointerDown={startPanelDrag} onDoubleClick={(e) => e.target === e.currentTarget && onSmall()}>
        {view === 'now' ? <Points /> : <IconBtn icon="back" label="Back" className={cx(ui.glass, s.back)} onClick={() => go('now')} />}
        <span className={cx(ui.glass, s.window)}>
          <IconBtn icon="minus" size={20} label="Make it small" onClick={onSmall} />
          <IconBtn icon="close" size={20} label={`Hide for ${RULES.panel.hideMin} minutes`} onClick={() => void hidePanelFor(RULES.panel.hideMin)} />
        </span>
      </header>
      {view === 'now' && <Now m={m} act={act} card={card} then={then} go={go} onTask={(id) => (setTask(id), go('task'))} />}
      {view === 'task' && <TaskView m={m} act={act} id={task} go={go} />}
      {view === 'then' && <ThenView m={m} go={go} run={run} />}
      {view === 'jot' && <JotView go={go} />}
      {children}
      <Toast />
    </main>
  );
}

function Points() {
  const v = useVocab();
  const theme = useThemeStore((x) => x.theme);
  const n = useBalances().pts.toLocaleString('en-IN');
  return (
    <button type="button" className={s.points} onClick={() => void openInMain('/me')} aria-label={`${n} ${v.pointsLong}. Open your page`}>
      <span className={ui.glass}>
        <i>
          <Icon name={`points_${theme}`} size={16} />
        </i>
        {n}
      </span>
    </button>
  );
}

function Now({ m, act, card, then, go, onTask }: Pick<OpenProps, 'm' | 'act' | 'card' | 'then' | 'go'> & { onTask: (id: string) => void }) {
  const { d } = m;
  const task = card.kind === 'task' ? d.tasks.find((t) => t.id === card.id) : null;
  const running = task && d.running?.task_id === task.id ? d.running : null;
  const steps = task ? orderedSteps(d.steps, task.id) : [];
  const done = steps.filter((x) => x.done).length;
  const step = steps.find((x) => !x.done);
  // The card of Today says the step above the title when nothing runs; here it has its own line.
  const sub = step && card.sub.startsWith('Step ') ? (task?.estimate_min ? `Next, ${lengthLabel(task.estimate_min)}` : 'Next') : card.sub;
  return (
    <>
      <section className={cx(ui.glass, s.now)} aria-label="Now">
        <button type="button" className={s.nowOpen} onClick={() => (task ? onTask(task.id) : void openInMain('/'))} aria-label={task ? `${card.title}, its steps` : card.title}>
          <span className={s.sub}>{sub}</span>
          <span className={s.title}>
            <Fit least={0.78}>{card.title}</Fit>
          </span>
          {step && <span className={cx(s.step, ui.cut)}>{`Step ${done + 1} of ${steps.length}: ${step.title}`}</span>}
        </button>
        <div className={s.nowButtons}>
          {running ? (
            <>
              <Btn className={ui.grow} onClick={() => void act.run({ ...card, act: 'done' })}>
                {step ? 'Step done' : 'Done'}
              </Btn>
              <Btn line className={s.square} aria-label="Pause" onClick={() => void act.pause(running.id)}>
                <Icon name="pause" size={20} />
              </Btn>
              <Btn line className={s.plus} onClick={() => void extendFocus(running.id, 10)}>
                +10 min
              </Btn>
            </>
          ) : (
            card.act && (
              <>
                <Btn className={ui.grow} onClick={() => void act.run(card)}>
                  {task && card.act === 'done' && step ? 'Step done' : ACT_LABEL[card.act]}
                </Btn>
                {task && (
                  <Btn line className={s.square} aria-label={card.act === 'start' ? `Done: ${card.title}` : `Start the clock: ${card.title}`} onClick={() => void (card.act === 'start' ? act.run({ ...card, act: 'done' }) : act.start(task))}>
                    <Icon name={card.act === 'start' ? 'tick' : 'play'} size={20} />
                  </Btn>
                )}
              </>
            )
          )}
        </div>
      </section>
      <section className={cx(ui.glass, s.then)}>
        <button type="button" onClick={() => go('then')} aria-label={`Then: ${then ?? 'nothing planned'}. What else there is`}>
          <span className={s.thenWord}>Then</span>
          <span className={cx(ui.cut, s.thenTitle)}>{then ?? 'What else there is'}</span>
        </button>
        <button type="button" onClick={() => go('jot')}>
          <Icon name="edit" size={19} />
          <span className={s.jot}>Jot something down</span>
        </button>
      </section>
    </>
  );
}

/** The task on now: its steps, the clock at another length, or something else instead. */
function TaskView({ m, act, id, go }: Pick<OpenProps, 'm' | 'act' | 'go'> & { id: string }) {
  const v = useVocab();
  const { d } = m;
  const task = d.tasks.find((t) => t.id === id && t.status === 'open');
  // Done meanwhile, here or on the phone.
  useEffect(() => void (!task && go('now')), [task, go]);
  if (!task) return null;
  const running = d.running?.task_id === id;
  const steps = orderedSteps(d.steps, id);
  const lengths = [...new Set([...RULES.panel.timerChips, clockOf(d.settings)])].sort((a, b) => a - b);
  return (
    <section className={cx(ui.glass, s.sheet)} aria-label={task.title}>
      <h2 className={s.sheetTitle}>{task.title}</h2>
      <div className={s.scroll}>
        {steps.map((x) => (
          <TickRow key={x.id} on={x.done} title={x.title} small={x.est_min ? `${x.est_min} min` : undefined} onClick={() => void act.tickStep(x.id)} />
        ))}
        <TextLink icon="stairs" className={s.first} onClick={() => void openStepsEditor(id)}>
          {steps.length ? 'Change the steps' : v.breakItUp}
        </TextLink>
        {!running && (
          <>
            <p className={s.ask}>Start the clock</p>
            <div className={ui.chips}>
              {lengths.map((min) => (
                <button key={min} type="button" className={ui.chip} onClick={() => (void act.round(id, min), go('now'))} aria-label={`Start the clock, ${min} minutes`}>
                  {min} min
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className={s.sheetFoot}>
        <Btn ghost onClick={() => go('then')}>
          Something else
        </Btn>
        <Btn ghost onClick={() => void openInMain(running ? `/focus/${id}` : `/tasks/${id}`)}>
          Open it
        </Btn>
      </div>
    </section>
  );
}

/** What else there is for today, one tap makes it Now; the four everyday things; how long he still works. */
function ThenView({ m, go, run }: Pick<OpenProps, 'm' | 'go' | 'run'>) {
  const v = useVocab();
  const { d } = m;
  const work = workDay(d.now, workOf(d.settings));
  const yesterday = useForYesterday();
  const now = d.route.now?.id;
  const choices = switchChoices(d.tasks, d.steps, work.phase === 'during' ? 'work' : 'personal', RULES.panel.switchMax, d.day).filter((c) => c.task.id !== now);
  const pinned = pinnedTask(d.settings.nowPin, d.tasks);
  const brk = d.running ? breakStatus(run, breakOf(d.settings)) : null;
  const pick = (id: string | null) => (void pinNow(id), go('now'));
  const line = [
    work.phase === 'during' ? fill(v.panel.workLeft, { t: formatDuration(work.minutesLeft) }) : work.phase === 'before' ? fill(v.panel.workBefore, { t: d.settings.workHours.start }) : work.phase === 'off' ? v.panel.workOff : v.panel.workAfter,
    brk && breakOf(d.settings) > 0 ? (brk.due ? v.panel.breakNow : fill(v.panel.breakIn, { t: formatDuration(brk.inMin) })) : '',
  ].filter(Boolean);
  return (
    <section className={cx(ui.glass, s.sheet)} aria-label="What else there is">
      <h2 className={s.sheetTitle}>What else there is</h2>
      <div className={s.scroll}>
        {choices.map(({ task: t, step }) => (
          <button key={t.id} type="button" className={s.choice} onClick={() => pick(t.id)} aria-label={`Do now: ${t.title}`}>
            <span className={ui.cut}>{t.title}</span>
            <small className={ui.cut}>{step ? step.title : [v.boxes[t.quadrant - 1], t.estimate_min ? lengthLabel(t.estimate_min) : ''].filter(Boolean).join(', ')}</small>
          </button>
        ))}
        {!choices.length && <p className={s.quiet}>Nothing else is waiting.</p>}
        {pinned && (
          <TextLink className={s.first} onClick={() => pick(null)}>
            {v.panel.unpin}
          </TextLink>
        )}
      </div>
      <div className={s.habits}>
        <HabitRow quiet />
        {yesterday.night && <ForYesterday plain className={s.yesterday} />}
      </div>
      <p className={s.quiet}>{line.join('. ')}</p>
    </section>
  );
}

const JOT_WHEN = [
  ['today', 'Later today'],
  ['week', 'This week'],
  ['someday', 'Someday'],
] as const;
/** The same line as everywhere: Enter is later today, Ctrl Enter is now. */
function JotView({ go }: Pick<OpenProps, 'go'>) {
  const add = useAddLine('hours');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const t = cleanCapture(text);
  const read = add.read(text);
  const run = async (to: AddTo) => {
    if (!t) return;
    setText('');
    setSaved((await add.add(t, to))?.say ?? null);
    if (to === 'now') go('now');
  };
  return (
    <section className={cx(ui.glass, s.sheet, s.short)} aria-label="Add a task">
      <h2 className={s.sheetTitle}>What needs doing?</h2>
      <form className={s.form} onSubmit={(e) => (e.preventDefault(), void run('line'))}>
        <input ref={input} className={ui.input} value={text} onChange={(e) => (setText(e.target.value), setSaved(null))} placeholder="Call the bank, 15 min" aria-label="What needs doing?" enterKeyHint="done" autoComplete="off" maxLength={200} onKeyDown={(e) => (e.key === 'Escape' ? go('now') : e.key === 'Enter' && (e.ctrlKey || e.metaKey) ? (e.preventDefault(), void run('now')) : undefined)} />
        <Btn block icon="play" disabled={!t} onClick={() => void run('now')}>
          Take it up now
        </Btn>
        <p className={cx(s.ask, s.keepSay)}>{t ? add.says(read) : 'Or keep it for'}</p>
        <div className={s.keeps}>
          {JOT_WHEN.map(([to, label]) => (
            <Btn key={to} line size="mid" className={s.keep} disabled={!t} onClick={() => void run(to)}>
              {label}
            </Btn>
          ))}
        </div>
      </form>
      <p className={s.quiet} role="status">
        {saved ?? 'Enter is later today, Ctrl Enter is now'}
      </p>
    </section>
  );
}
