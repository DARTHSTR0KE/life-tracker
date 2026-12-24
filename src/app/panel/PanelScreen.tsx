import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../../components/Icon';
import { Bar, Btn, cx, Heading, IconBtn, TextLink, Tick } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { Face } from '../../characters/Person';
import { breakLines, linesFor, pickLine } from '../../content/messages';
import { ensureSeeded } from '../../data/base';
import { readPages } from '../../data/booksRepo';
import { updateHabits } from '../../data/habitsRepo';
import { useActiveFocus, useAllSteps, useCurrentBook, useHabitDay, useNow, useSettings, useTasks, useTodayKey, useTargets } from '../../data/hooks';
import { db } from '../../data/db';
import { completeTask, extendFocus, finishFocus, pauseFocus, pinNow, startFocus, toggleStep } from '../../data/tasksRepo';
import { useLiveQuery } from 'dexie-react-hooks';
import { RULES } from '../../rules/config';
import { habitCompletion, type HabitId } from '../../rules/habits';
import { breakStatus, continuousFocusMin, focusRunStart, formatDuration, mmss, panelHeight, panelNext, PANEL_SIZE, panelPlan, panelSteps, panelTransition, switchChoices, workDay } from '../../rules/panel';
import { hidePanelFor, onDesktopEvent, openInMain, openStepsEditor, setPanelWindowSize, startPanelDrag, type PanelMode } from '../../platform/desktop';
import { CapturePicker } from '../../components/CapturePicker';
import { cleanCapture } from '../../rules/capture';
import { lengthLabel, todayTasks } from '../../rules/route';
import { pauseNudges } from '../../platform/nudgeLog';
import { useThemeStore, useVocab } from '../../theme/themeStore';
import { fill } from '../../theme/vocabulary';
import { useFeedback } from '../feedback';
import { ForYesterday, useForYesterday } from '../ForYesterday';
import { useDay } from '../useDay';
import { useWorld } from '../useWorld';
import { WorldScene } from '../WorldScene';
import { usePanelNudges } from './usePanelNudges';
import s from './panel.module.css';
import { workOf } from '../../data/settings';

const MODE_KEY = 'lt-panel-mode';
const CAPTURE_FLASH_MS = 2000;

function readMode(): PanelMode {
  try {
    return localStorage.getItem(MODE_KEY) === 'pill' ? 'pill' : 'expanded';
  } catch {
    return 'expanded';
  }
}

/** Stable pseudo-random 0..1 from a string, so the line doesn't change on every render. */
function seeded(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => ((h >>> 0) % 1000) / 1000;
}

/**
 * The Windows floating panel: Ro in his world, what is now with its timer, the next things, and a
 * place to note something. Shrinks to one line. Also works in a browser at #/panel.
 */
export function PanelScreen() {
  const v = useVocab();
  const theme = useThemeStore((st) => st.theme);
  const settings = useSettings();
  const day = useTodayKey();
  const now = useNow(1000);
  const yesterday = useForYesterday();
  const night = useHabitDay(yesterday.night ?? '');
  const todayRow = useHabitDay(day);
  const targets = useTargets(yesterday.on && yesterday.night ? yesterday.night : day);
  /** The day the habit buttons are for. */
  const habitDay = yesterday.on ? yesterday.night! : day;
  const row = yesterday.on ? night : todayRow;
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
  // Steps have no choice, so yesterday's are never asked for.
  const done = { ...habitCompletion(habits, targets), ...(yesterday.on ? { walk: true } : {}) };
  const world = useWorld();
  const leftToday = todayTasks(tasks, day).length;
  const plan = panelPlan({ tasks, steps, habitsDone: done, now, workHours: workOf(settings), pin: settings.nowPin, focusTaskId: focus?.task_id, today: day });
  const choices = switchChoices(tasks, steps, plan.list, RULES.panel.switchMax, day);
  const item = plan.now;
  const work = workDay(now, workOf(settings));
  const contMin = continuousFocusMin(sessions, now);
  const brk = focus ? breakStatus(contMin, settings.breakMin) : { due: false, inMin: 0 };
  const runStart = focus ? focusRunStart(sessions) : null;
  const showBreak = brk.due && (breakDismissedAt === null || runStart === null || breakDismissedAt < runStart);

  const habitTitle = (h: HabitId) =>
    fill(v.habitNames[h], { n: h === 'walk' ? targets.steps.toLocaleString('en-IN') : targets.pages });
  const nowTitle = item ? (item.kind === 'task' ? item.task.title : habitTitle(item.habit)) : '';
  const nowTask = item?.kind === 'task' ? item.task : null;
  const focusOnNow = focus && (!nowTask || focus.task_id === nowTask.id) ? focus : null;
  const focusEnd = focusOnNow ? Date.parse(focusOnNow.started_at) + focusOnNow.planned_min * 60_000 : null;
  const left = focusEnd !== null ? focusEnd - now.getTime() : null;

  usePanelNudges({ now, day: yesterday.night ?? day, settings, item, title: nowTitle, stepTitle: item?.kind === 'task' ? (item.step?.title ?? null) : null, work, breakDue: brk.due, contMin, runStart });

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
    yesterday.used();
    if (h === 'pushups') report(await updateHabits({ pushups_done: true }, { day: habitDay }));
    else if (h === 'plank') report(await updateHabits({ plank_done: true }, { day: habitDay }));
    else if (h === 'read') report(book ? await readPages(book.id, 5, habitDay) : await updateHabits({ pages_read: habits.pages_read + 5 }, { day: habitDay }));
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

  const f = item?.kind === 'task' && item.stepTotal ? item.stepIndex / item.stepTotal : left !== null && focusOnNow ? 1 - Math.max(0, left) / (focusOnNow.planned_min * 60_000) : 0;
  const timeLine = left !== null ? (left > 60_000 ? `${Math.round(left / 60_000)} min left` : left > 0 ? 'under a minute left' : 'time is up') : nowTask?.estimate_min ? `about ${nowTask.estimate_min} min` : '';
  const workLabel =
    work.phase === 'during' ? fill(v.panel.workLeft, { t: formatDuration(work.minutesLeft) }) : work.phase === 'before' ? fill(v.panel.workBefore, { t: settings.workHours.start }) : work.phase === 'off' ? v.panel.workOff : v.panel.workAfter;
  const breakLabel = focus && settings.breakMin > 0 ? (brk.due ? v.panel.breakNow : fill(v.panel.breakIn, { t: formatDuration(brk.inMin) })) : '';
  const next = panelNext(useDay().route.later, plan.upNext, nowTask?.id ?? null);
  const message = showBreak || moment ? line : '';

  // The window is as tall as what is in it, worked out from the counts (never measured: following
  // the content made Windows loop).
  const height = panelHeight({ item: !!item, steps: nowSteps?.shown.length ?? 0, more: !!nowSteps?.more, next: next.length, message: !!message, buttons: showBreak, open: !!picking || switching });
  useEffect(() => {
    if (mode === 'expanded') void setPanelWindowSize({ width: PANEL_SIZE.expanded.width, height }).catch(() => {});
  }, [mode, height]);

  if (mode === 'pill') {
    return (
      <div className={s.stage}>
        <div className={s.pill} onPointerDown={startPanelDrag} onDoubleClick={() => changeMode('expanded')}>
          <Face mood={focusOnNow ? 'ring' : 'open'} size={44} />
          <span className={ui.grow}>
            <span className={s.pillTitle} title={nowTitle}>
              {nowTitle || v.panel.clear}
            </span>
            {item && <Bar value={f} />}
          </span>
          {left !== null && (
            <span className={cx(ui.h, s.pillTime)} role="timer" aria-label={`${mmss(left)} left`}>
              {mmss(left)}
            </span>
          )}
          <IconBtn icon="up" size={20} label="Expand panel" onClick={() => changeMode('expanded')} className={s.pillBtn} />
          {item && <Tick done={false} size={26} label={`${doneLabel}: ${nowTitle}`} onChange={() => void onDone()} />}
        </div>
      </div>
    );
  }

  return (
    <div className={s.stage}>
      <main className={s.panel} style={{ height }} aria-label="Floating panel">
        <header className={s.scene} onPointerDown={startPanelDrag} onDoubleClick={() => changeMode('pill')}>
          <WorldScene world={world} at={0.3} h={260} viewH={400} />
          <div className={ui.scrim} />
          <span className={cx(s.left, ui.shade)}>{leftToday ? `${leftToday} left today` : 'All done for today'}</span>
          <IconBtn icon="minus" size={20} label="Shrink to a pill" onClick={() => changeMode('pill')} className={s.winBtn} />
          <IconBtn icon="close" size={20} label={`Hide for ${RULES.panel.hideMin} minutes`} onClick={() => void hidePanelFor(RULES.panel.hideMin)} className={s.winBtn} />
        </header>

        <div className={s.scroll}>
          {message && (
            <section className={s.message} aria-label={`${v.characterName}: ${message}`}>
              <Face mood={showBreak ? 'happy' : 'star'} size={40} />
              <div className={ui.grow}>
                <p>{message}</p>
                {showBreak && (
                  <div className={ui.row}>
                    <TextLink
                      onClick={async () => {
                        if (focus) await finishFocus(focus.id, true);
                        setBreakDismissedAt(now.getTime());
                      }}
                    >
                      {v.moments.startBreak}
                    </TextLink>
                    <TextLink quiet onClick={() => setBreakDismissedAt(now.getTime())}>
                      {v.moments.skipOnce}
                    </TextLink>
                  </div>
                )}
              </div>
            </section>
          )}

          {picking ? (
            <section aria-label={v.capture.pickTitle}>
              <CapturePicker key={picking} text={picking} compact onSaved={onCaptured} />
              <TextLink quiet onClick={() => setPicking(null)}>
                {v.panel.back}
              </TextLink>
            </section>
          ) : switching ? (
            <section aria-label={v.panel.switchTitle}>
              <div className={ui.between}>
                <Heading>{v.panel.switchTitle}</Heading>
                <TextLink quiet onClick={() => setSwitching(false)}>
                  {v.panel.back}
                </TextLink>
              </div>
              <ul className={s.list}>
                {choices.map(({ task: t, step }) => (
                  <li key={t.id}>
                    <button type="button" className={s.choice} aria-current={nowTask?.id === t.id || undefined} onClick={() => void doNow(t.id)}>
                      <span className={ui.cut}>{t.title}</span>
                      <span className={cx(ui.faint, ui.cut)}>{step ? step.title : v.boxes[t.quadrant - 1]}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {plan.pinned && <TextLink onClick={() => void doNow(null)}>{v.panel.unpin}</TextLink>}
            </section>
          ) : (
            <>
              {item ? (
                <section aria-label="Now">
                  <div className={ui.between}>
                    <span className={s.nowLabel} role={left !== null ? 'timer' : undefined}>
                      {[v.panel.nowLabel, timeLine, plan.pinned ? v.panel.pinned.toLowerCase() : ''].filter(Boolean).join(', ')}
                    </span>
                    {choices.length > 0 && <TextLink onClick={() => setSwitching(true)}>{v.panel.switchNow}</TextLink>}
                  </div>
                  <Heading size="title" className={s.title}>
                    {nowTitle}
                  </Heading>
                  <Bar value={f} />
                  <div className={s.buttons}>
                    {focusOnNow ? (
                      <Btn ghost size="mid" onClick={() => void pauseFocus(focusOnNow.id)}>
                        Pause
                      </Btn>
                    ) : (
                      <Btn ghost size="mid" onClick={() => void onRing()} aria-label={`${v.panel.startTimer}, ${settings.focusMin} min`}>
                        Start
                      </Btn>
                    )}
                    <Btn size="mid" icon="tick" className={ui.grow} onClick={() => void onDone()}>
                      {item.kind === 'task' && item.step ? 'Step done' : doneLabel}
                    </Btn>
                  </div>
                  <div className={s.more}>
                    {nowTask && !focusOnNow && RULES.panel.timerChips.map((m) => (
                      <TextLink key={m} quiet onClick={() => void startFocus(nowTask.id, m)} label={`${v.panel.startTimer}, ${m} min`}>
                        {`${m} min`}
                      </TextLink>
                    ))}
                    {focusOnNow && <TextLink quiet onClick={() => void onPlus10()}>{v.panel.plus10}</TextLink>}
                    {nowTask && <TextLink quiet onClick={() => void openStepsEditor(nowTask.id)}>{v.breakItUp}</TextLink>}
                    {(yesterday.on || (item.kind === 'habit' && item.habit !== 'walk')) && <ForYesterday plain />}
                  </div>
                </section>
              ) : (
                <Heading size="title" className={s.title}>
                  {v.panel.clear}
                </Heading>
              )}

              {nowTask && nowSteps && nowSteps.total > 0 && (
                <ul className={s.list} aria-label={`${v.stepsLabel}: ${nowTask.title}`}>
                  {nowSteps.shown.map((st) => (
                    <li key={st.id} className={cx(s.step, st.done && s.stepDone, st.id === nowSteps.shown.find((x) => !x.done)?.id && s.current)}>
                      <Tick done={st.done} size={22} label={st.title} onChange={async () => report(await toggleStep(st.id))} />
                      <span className={cx(ui.grow, ui.cut)}>{st.title}</span>
                      {st.est_min ? <span className={ui.faint}>{st.est_min} min</span> : null}
                    </li>
                  ))}
                  {nowSteps.more > 0 && (
                    <li>
                      <TextLink quiet onClick={() => void openStepsEditor(nowTask.id)}>{`${nowSteps.more} more steps`}</TextLink>
                    </li>
                  )}
                </ul>
              )}

              {next.length > 0 && (
                <ul className={s.list} aria-label={v.panel.upNext}>
                  {next.map(({ id, title, time, task: t }) => (
                    <li key={id} className={s.next}>
                      {t ? <Tick done={false} label={title} onChange={async () => report(await completeTask(id), { vars: { task: title } })} /> : <span className={s.noTick}><Icon name="pin" size={20} /></span>}
                      <button type="button" className={s.choice} onClick={() => void (t ? doNow(id) : openInMain('/'))} aria-label={t ? `${v.panel.doNow}: ${title}` : title}>
                        <span className={ui.cut}>{title}</span>
                        <span className={ui.faint}>{time ?? (t?.estimate_min ? lengthLabel(t.estimate_min) : t ? v.boxes[t.quadrant - 1] : 'Today')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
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
          <Icon name="plus" size={20} />
          <input ref={inputRef} className={s.captureInput} value={note} onChange={(e) => setNote(e.target.value)} placeholder={captured ?? v.panel.capture} aria-label={v.brainDump} enterKeyHint="done" />
        </form>

        <footer className={s.work}>
          <span className={s.workFill} role="progressbar" aria-label="Work day" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(work.fraction * 100)} style={{ transform: `scaleX(${work.fraction})` }} />
          <span>{workLabel}</span>
          <span>{breakLabel}</span>
        </footer>
      </main>
    </div>
  );
}
