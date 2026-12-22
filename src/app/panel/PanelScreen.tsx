import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Check, ChevronUp, Minus, Plus, X } from 'lucide-react';
import { Character } from '../../components/Character';
import { PanelCouple } from '../SpecialHome';
import { breakLines, linesFor, pickLine } from '../../content/messages';
import { CAST } from '../../characters/cast';
import { ensureSeeded } from '../../data/base';
import { readPages } from '../../data/booksRepo';
import { updateToday } from '../../data/habitsRepo';
import { useActiveFocus, useAllSteps, useCurrentBook, useHabitDay, useNow, useSettings, useTasks, useTodayKey } from '../../data/hooks';
import { db } from '../../data/db';
import { completeTask, extendFocus, finishFocus, pinNow, startFocus, toggleStep } from '../../data/tasksRepo';
import { useLiveQuery } from 'dexie-react-hooks';
import { RULES } from '../../rules/config';
import { habitCompletion, type HabitId } from '../../rules/habits';
import { breakStatus, continuousFocusMin, focusRunStart, formatDuration, PANEL_SIZE, panelPlan, panelSteps, panelTransition, switchChoices, workDay } from '../../rules/panel';
import { hidePanelFor, onDesktopEvent, openInMain, openStepsEditor, setPanelWindowSize, startPanelDrag, type PanelMode } from '../../platform/desktop';
import { CapturePicker } from '../../components/CapturePicker';
import { cleanCapture } from '../../rules/capture';
import { pauseNudges } from '../../platform/nudgeLog';
import { useThemeStore, useVocab } from '../../theme/themeStore';
import { fill } from '../../theme/vocabulary';
import { useFeedback } from '../feedback';
import { estimateLabel } from '../taskLabels';
import { usePanelNudges } from './usePanelNudges';
import s from './panel.module.css';

const MODE_KEY = 'lt-panel-mode';
const CAPTURE_FLASH_MS = 2000;

function readMode(): PanelMode {
  try {
    return localStorage.getItem(MODE_KEY) === 'pill' ? 'pill' : 'expanded';
  } catch {
    return 'expanded';
  }
}

function mmss(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/** Stable pseudo-random 0..1 from a string, so the line doesn't change on every render. */
function seeded(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => ((h >>> 0) % 1000) / 1000;
}

/**
 * The Windows floating panel (Phase 3): a phone-sized notification stack that stays above other
 * windows. Character line, the NOW task with a countdown ring, Done / +10 min / Break it up,
 * Up next, brain dump and the work-day bar. Shrinks to a pill. Also works in a browser at #/panel.
 */
export function PanelScreen() {
  const v = useVocab();
  const theme = useThemeStore((st) => st.theme);
  const settings = useSettings();
  const day = useTodayKey();
  const now = useNow(1000);
  const row = useHabitDay(day);
  const tasks = useTasks();
  const steps = useAllSteps();
  const book = useCurrentBook();
  const focus = useActiveFocus();
  const sessions = useLiveQuery(() => db.focus_sessions.filter((f) => !f.deleted_at).toArray(), [], []);
  const report = useFeedback((st) => st.report);
  const moment = useFeedback((st) => st.moment);
  const dismissMoment = useFeedback((st) => st.dismissMoment);

  const [mode, setMode] = useState<PanelMode>(readMode);
  const [note, setNote] = useState('');
  const [switching, setSwitching] = useState(false);
  const [captured, setCaptured] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [breakDismissedAt, setBreakDismissedAt] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => void ensureSeeded(), []);

  // The window has two fixed sizes and changes size at most once per mode change (see
  // panelTransition). Changes run one after another, so a quick double press can't interleave.
  const modeRef = useRef(mode);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const changeMode = useCallback((to: PanelMode, opts: { capture?: boolean } = {}) => {
    queue.current = queue.current.then(async () => {
      for (const step of panelTransition(modeRef.current, to, opts)) {
        if (step.kind === 'resize') await setPanelWindowSize(step).catch(() => {});
        else if (step.kind === 'mode') {
          modeRef.current = step.mode;
          flushSync(() => setMode(step.mode));
          try {
            localStorage.setItem(MODE_KEY, step.mode);
          } catch {
            /* fine */
          }
        } else inputRef.current?.focus();
      }
    });
  }, []);

  // Once on load: the window matches the remembered mode.
  useEffect(() => void setPanelWindowSize(PANEL_SIZE[modeRef.current]).catch(() => {}), []);

  // Events from the Windows app: shortcut, the pill coming back after ×, tray "Pause nudges 1 h".
  useEffect(() => {
    const offs = [
      onDesktopEvent('panel:capture', () => changeMode('expanded', { capture: true })),
      onDesktopEvent('panel:pill', () => changeMode('pill')),
      onDesktopEvent<number>('nudges:pause', (min) => pauseNudges(min || RULES.panel.pauseNudgesMin, new Date())),
    ];
    return () => offs.forEach((off) => off());
  }, [changeMode]);

  // A moment line (after Done) shows for a few seconds, then the nudge line returns.
  useEffect(() => {
    if (!moment) return;
    const id = setTimeout(dismissMoment, 8000);
    return () => clearTimeout(id);
  }, [moment, dismissMoment]);

  const habits = row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
  const done = habitCompletion(habits, settings.targets);
  const plan = panelPlan({ tasks, steps, habitsDone: done, now, workHours: settings.workHours, pin: settings.nowPin });
  const choices = switchChoices(tasks, steps, plan.list);
  const item = plan.now;
  const work = workDay(now, settings.workHours);
  const contMin = continuousFocusMin(sessions, now);
  const brk = focus ? breakStatus(contMin, settings.breakMin) : { due: false, inMin: 0 };
  const runStart = focus ? focusRunStart(sessions) : null;
  const showBreak = brk.due && (breakDismissedAt === null || runStart === null || breakDismissedAt < runStart);

  const habitTitle = (h: HabitId) =>
    fill(v.habitNames[h], { n: h === 'walk' ? settings.targets.steps.toLocaleString('en-IN') : settings.targets.pages });
  const nowTitle = item ? (item.kind === 'task' ? item.task.title : habitTitle(item.habit)) : '';
  const nowTask = item?.kind === 'task' ? item.task : null;
  const focusOnNow = focus && (!nowTask || focus.task_id === nowTask.id) ? focus : null;
  const focusEnd = focusOnNow ? Date.parse(focusOnNow.started_at) + focusOnNow.planned_min * 60_000 : null;
  const left = focusEnd !== null ? focusEnd - now.getTime() : null;

  usePanelNudges({ now, day, settings, item, title: nowTitle, stepTitle: item?.kind === 'task' ? (item.step?.title ?? null) : null, work, breakDue: brk.due, contMin, runStart });

  // The character's line: break reminder, a moment after a win, or a nudge about NOW.
  const line = useMemo(() => {
    if (showBreak) {
      const p = pickLine(breakLines(theme), [], { n: contMin }, seeded(`break-${runStart}`));
      return p?.line ?? '';
    }
    if (moment) {
      const p = pickLine(linesFor(theme, moment.moment), [], { streak: '', task: nowTitle, ...moment.vars }, seeded(`${moment.id}`));
      if (p) return p.line;
    }
    if (!item) return v.panel.clear;
    const task = item.kind === 'task' ? (item.step?.title ?? item.task.title) : v.habitShort[item.habit];
    const p = pickLine(linesFor(theme, 'nudge'), [], { task, streak: '' }, seeded(`${day}-${task}`));
    return p?.line ?? '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBreak, moment?.id, theme, item?.kind, nowTitle, item?.kind === 'task' ? item.step?.id : null, day, v]);

  const onDone = async () => {
    if (!item) return;
    if (item.kind === 'task') {
      if (item.step) report(await toggleStep(item.step.id));
      else {
        if (focusOnNow) await finishFocus(focusOnNow.id, true);
        report(await completeTask(item.task.id), { vars: { task: item.task.title } });
      }
      return;
    }
    const h = item.habit;
    if (h === 'pushups') report(await updateToday({ pushups_done: true }));
    else if (h === 'plank') report(await updateToday({ plank_done: true }));
    else if (h === 'read') report(book ? await readPages(book.id, 5) : await updateToday({ pages_read: habits.pages_read + 5 }));
    else await openInMain('/');
  };
  const doneLabel = item?.kind === 'habit' ? (item.habit === 'read' ? '+5 pages' : item.habit === 'walk' ? 'Enter steps' : v.done) : v.done;

  const onPlus10 = async () => {
    if (focus) await extendFocus(focus.id, 10);
    else await startFocus(nowTask?.id ?? null, 10);
  };
  /** Make a task NOW (Up next row, Switch list); the old NOW goes back to Up next. */
  const doNow = async (taskId: string | null) => {
    setSwitching(false);
    await pinNow(taskId);
  };
  const onRing = async () => {
    if (!focusOnNow) await startFocus(nowTask?.id ?? null, settings.focusMin);
  };

  /** Brain dump: Enter opens the box picker (Phase 4b); the line is saved as a task from there. */
  const saveNote = () => {
    const t = cleanCapture(note);
    if (!t) return;
    setSwitching(false);
    setPicking(t);
  };
  const onCaptured = (message: string) => {
    setPicking(null);
    setNote('');
    setCaptured(message);
    setTimeout(() => setCaptured(null), CAPTURE_FLASH_MS);
  };
  const nowSteps = nowTask ? panelSteps(steps, nowTask.id) : null;

  const boxName = nowTask ? v.boxes[nowTask.quadrant - 1] : v.habits;
  const sub =
    item?.kind === 'task'
      ? item.step
        ? fill(v.panel.stepOf, { i: item.stepIndex + 1, n: item.stepTotal, s: item.step.title })
        : item.stepTotal > 0
          ? v.panel.allStepsDone
          : nowTask?.estimate_min
            ? estimateLabel(nowTask.estimate_min)
            : ''
      : item
        ? v.panel.habitSub
        : '';
  const timerText = left !== null ? mmss(left) : nowTask?.estimate_min ? `~${nowTask.estimate_min}` : '—';
  // No estimate and no timer: offer quick timer chips instead of a ring with a dash.
  const showRing = !!focusOnNow || !!nowTask?.estimate_min;
  const showChips = !!nowTask && !focusOnNow && !nowTask.estimate_min;
  const ringValue = left !== null && focusOnNow ? Math.max(0, left) / (focusOnNow.planned_min * 60_000) : 0;
  const workLabel =
    work.phase === 'during'
      ? fill(v.panel.workLeft, { t: formatDuration(work.minutesLeft) })
      : work.phase === 'before'
        ? fill(v.panel.workBefore, { t: settings.workHours.start })
        : v.panel.workAfter;
  const breakLabel = focus && settings.breakMin > 0 ? (brk.due ? v.panel.breakNow : fill(v.panel.breakIn, { t: formatDuration(brk.inMin) })) : '';
  const character = CAST[theme].companion;

  if (mode === 'pill') {
    return (
      <div className={s.stage}>
        <div className={s.pill} onPointerDown={startPanelDrag} onDoubleClick={() => changeMode('expanded')}>
          <span className={s.pillAvatar} aria-hidden>
            <Character id={character} avatar size={36} />
          </span>
          <span className={s.pillTitle} title={nowTitle}>
            {nowTitle || v.panel.clear}
          </span>
          <span className={s.pillTime} role="timer" aria-label={left !== null ? `${mmss(left)} left` : 'No timer running'}>
            {left !== null ? mmss(left) : ''}
          </span>
          <button type="button" className={s.iconBtn} onClick={() => changeMode('expanded')} aria-label="Expand panel">
            <ChevronUp size={18} aria-hidden />
          </button>
          {item && (
            <button type="button" className={s.pillDone} onClick={onDone} aria-label={`${doneLabel}: ${nowTitle}`}>
              <Check size={18} strokeWidth={2.6} aria-hidden />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={s.stage}>
      <main className={s.panel} aria-label="Floating panel">
        <header className={s.head} onPointerDown={startPanelDrag} onDoubleClick={() => changeMode('pill')}>
          <span className={s.headLabel}>
            {v.panel.header}
          </span>
          <button type="button" className={s.iconBtn} onClick={() => changeMode('pill')} aria-label="Shrink to a pill">
            <Minus size={18} aria-hidden />
          </button>
          <button type="button" className={s.iconBtn} onClick={() => void hidePanelFor(RULES.panel.hideMin)} aria-label={`Hide for ${RULES.panel.hideMin} minutes`}>
            <X size={18} aria-hidden />
          </button>
        </header>

        <div className={s.scroll}>
          <PanelCouple />
          <section className={s.message} aria-label={`${v.characterName}: ${line}`}>
            <span className={s.character}>
              <Character id={character} pose={showBreak ? 'hold' : 'idle'} prop="mug" size={84} />
            </span>
            <div className={s.bubbleWrap}>
              <p className={s.bubble}>{line}</p>
              {showBreak && (
                <div className={s.breakActions}>
                  <button
                    type="button"
                    className={s.smallBtn}
                    onClick={async () => {
                      if (focus) await finishFocus(focus.id, true);
                      setBreakDismissedAt(now.getTime());
                    }}
                  >
                    {v.moments.startBreak}
                  </button>
                  <button type="button" className={s.smallBtn} onClick={() => setBreakDismissedAt(now.getTime())}>
                    {v.moments.skipOnce}
                  </button>
                </div>
              )}
            </div>
          </section>

          {picking ? (
            <section className={s.picker} aria-label={v.capture.pickTitle}>
              <CapturePicker key={picking} text={picking} compact onSaved={onCaptured} />
              <button type="button" className={s.linkBtn} onClick={() => setPicking(null)}>
                {v.panel.back}
              </button>
            </section>
          ) : switching ? (
            <section className={s.switcher} aria-label={v.panel.switchTitle}>
              <div className={s.switchHead}>
                <h2 className={s.sectionLabel}>{v.panel.switchTitle}</h2>
                <button type="button" className={s.linkBtn} onClick={() => setSwitching(false)}>
                  {v.panel.back}
                </button>
              </div>
              <ul className={s.list}>
                {choices.map(({ task: t, step }) => {
                  const current = nowTask?.id === t.id;
                  return (
                    <li key={t.id}>
                      <button type="button" className={s.choice} aria-current={current || undefined} onClick={() => void doNow(t.id)}>
                        <span className={s.choiceTitle}>{t.title}</span>
                        <span className={s.choiceSub}>
                          {v.boxes[t.quadrant - 1]}
                          {step ? ` · ${step.title}` : ''}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {plan.pinned && (
                <button type="button" className={s.btn} onClick={() => void doNow(null)}>
                  {v.panel.unpin}
                </button>
              )}
            </section>
          ) : (
          <>
            {item && (
              <section className={s.now} aria-label="Now">
                {showRing && (
                  <button
                    type="button"
                    className={s.ring}
                    onClick={onRing}
                    disabled={!!focusOnNow}
                    aria-label={focusOnNow ? `${timerText} left` : `${v.panel.startTimer}, ${settings.focusMin} min`}
                    title={focusOnNow ? undefined : `${v.panel.startTimer} · ${settings.focusMin} min`}
                  >
                    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden focusable="false">
                      <circle className={s.ringTrack} cx="32" cy="32" r="27" />
                      {ringValue > 0 && (
                        <circle
                          className={s.ringBar}
                          cx="32"
                          cy="32"
                          r="27"
                          strokeDasharray={`${ringValue * 169.6} 169.6`}
                          transform="rotate(-90 32 32)"
                        />
                      )}
                    </svg>
                    <span className={s.ringText} role={focusOnNow ? 'timer' : undefined}>
                      {timerText}
                    </span>
                  </button>
                )}
                <div className={s.nowText}>
                  <div className={s.nowLabelRow}>
                    <span className={s.nowLabel}>
                      {fill(v.panel.nowLabel, { box: boxName })}
                      {plan.pinned ? ` · ${v.panel.pinned}` : ''}
                    </span>
                    {choices.length > 0 && (
                      <button type="button" className={s.switchBtn} onClick={() => setSwitching(true)}>
                        {v.panel.switchNow}
                      </button>
                    )}
                  </div>
                  <span className={s.nowTitle}>{nowTitle}</span>
                  {sub && <span className={s.nowSub}>{sub}</span>}
                  {showChips && nowTask && (
                    <div className={s.chips} role="group" aria-label={v.panel.timerChips}>
                      {RULES.panel.timerChips.map((m) => (
                        <button key={m} type="button" className={s.chip} onClick={() => void startFocus(nowTask.id, m)} aria-label={`${v.panel.startTimer}, ${m} min`}>
                          {m} min
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {item && (
              <div className={s.actions} style={{ gridTemplateColumns: nowTask ? '1fr 1fr 1fr' : '1fr 1fr' }}>
                <button type="button" className={s.doneBtn} onClick={onDone}>
                  {doneLabel}
                </button>
                <button type="button" className={s.btn} onClick={onPlus10}>
                  {v.panel.plus10}
                </button>
                {nowTask && (
                  <button type="button" className={s.btn} onClick={() => void openStepsEditor(nowTask.id)}>
                    {v.breakItUp}
                  </button>
                )}
              </div>
            )}

            {nowTask && nowSteps && nowSteps.total > 0 && (
              <section className={s.steps} aria-label={`${v.stepsLabel}: ${nowTask.title}`}>
                <h2 className={s.sectionLabel}>
                  {v.stepsLabel} · {nowSteps.done}/{nowSteps.total}
                </h2>
                <ul className={s.list}>
                  {nowSteps.shown.map((st) => (
                    <li key={st.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={st.done}
                        className={`${s.stepRow} ${st.done ? s.stepDone : ''} ${st.id === nowSteps.shown.find((x) => !x.done)?.id ? `${s.stepCurrent} lt-selected` : ''}`}
                        onClick={async () => report(await toggleStep(st.id))}
                      >
                        <span className={s.stepBox} aria-hidden>
                          {st.done && <Check size={14} strokeWidth={3} />}
                        </span>
                        <span className={s.stepTitle}>{st.title}</span>
                        {st.est_min ? <span className={s.rowValue}>{st.est_min} min</span> : null}
                      </button>
                    </li>
                  ))}
                </ul>
                {nowSteps.more > 0 && (
                  <button type="button" className={s.linkBtn} onClick={() => void openStepsEditor(nowTask.id)}>
                    +{nowSteps.more} more
                  </button>
                )}
              </section>
            )}

            {plan.upNext.length > 0 && (
              <section className={s.upNext} aria-label={v.panel.upNext}>
                <h2 className={s.sectionLabel}>{fill(v.panel.upNextMore, { n: plan.upNext.length })}</h2>
                <ul className={s.list}>
                  {plan.upNext.map((t) => (
                    <li key={t.id}>
                      <button type="button" className={s.row} onClick={() => void doNow(t.id)} aria-label={`${v.panel.doNow}: ${t.title}`}>
                        <span className={s.rowTitle}>{t.title}</span>
                        {t.estimate_min ? <span className={s.rowValue}>~{t.estimate_min} min</span> : null}
                        <span className={s.rowHint} aria-hidden>
                          {v.panel.doNow}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
          )}
        </div>

        <form
          className={s.capture}
          onSubmit={(e) => {
            e.preventDefault();
            void saveNote();
          }}
        >
          <input
            ref={inputRef}
            className={s.captureInput}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={captured ?? v.panel.capture}
            aria-label={v.brainDump}
            enterKeyHint="done"
          />
          <button type="submit" className={s.captureAdd} aria-label={`Add to ${v.brainDump}`}>
            <Plus size={18} aria-hidden />
          </button>
        </form>

        <footer className={s.work}>
          <div className={s.workText}>
            <span>{workLabel}</span>
            {breakLabel && <span>{breakLabel}</span>}
          </div>
          <div className={s.workTrack} role="progressbar" aria-label="Work day" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(work.fraction * 100)}>
            <div className={s.workFill} style={{ width: `${work.fraction * 100}%` }} />
          </div>
        </footer>
      </main>
    </div>
  );
}
