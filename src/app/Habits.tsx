import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { create } from 'zustand';
import { Btn } from '../components/kit';
import { NumberSheet } from '../components/NumberSheet';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { currentBook, readPages, restorePages } from '../data/booksRepo';
import { startReadClock } from '../data/clocksRepo';
import { updateHabits, type HabitPatch } from '../data/habitsRepo';
import { useCurrentBook, useHabitDay, useSettings, useTargets, useTodayKey } from '../data/hooks';
import { RULES } from '../rules/config';
import { habitCompletion, PAGE_MIN, type HabitId } from '../rules/habits';
import { HabitDial } from '../components/HabitDial';
import type { IconName } from '../components/Icon';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { ForYesterday, useForYesterday } from './ForYesterday';
import { celebrateHabits, celebratePages } from './moments';
import { NoStepsNotice } from './NoStepsNotice';
import { useExercising } from './usePictureNow';
import css from './habits.module.css';

/** The plank timer keeps going when you look at another screen. */
const usePlank = create<{ endsAt: number | null; /** How long, in seconds (his number in Settings). */ s: number; day: string; start: (day: string, s: number) => void; stop: () => void }>()((set) => ({
  endsAt: null,
  s: 60,
  /** The day it was started for: one begun at 23:59 is not tomorrow's. */
  day: '',
  start: (day, s) => set({ endsAt: Date.now() + s * 1000, s, day }),
  stop: () => set({ endsAt: null }),
}));

/** A day's habits and how to change them (same rules, same Undo everywhere). Today's, unless told otherwise. */
export function useHabits(on?: string | null) {
  const today = useTodayKey();
  const day = on ?? today;
  const targets = useTargets(day);
  const row = useHabitDay(day);
  const book = useCurrentBook();
  const report = useFeedback((s) => s.report);
  const state = row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
  /** `plankS`: how long the plank was, when the timer knows. */
  const change = async (patch: HabitPatch, plankS?: number) => {
    const prev = Object.fromEntries(Object.keys(patch).map((k) => [k, state[k as keyof HabitPatch]])) as HabitPatch;
    const out = await updateHabits(patch, { day, plankS });
    const undo = () => updateHabits(prev, { day }).then(() => undefined);
    report(out, { undo });
    void celebrateHabits(state, { ...state, ...patch }, out, undo);
  };
  const addPages = async (n: number) => {
    if (!book) return change({ pages_read: state.pages_read + n });
    const out = await readPages(book.id, n, day);
    const undo = () => restorePages(book.id, book.current_page, state.pages_read, day);
    report(out, { undo });
    void celebratePages(n, state, { ...state, pages_read: state.pages_read + n }, out, undo);
  };
  return { day, state, targets, done: habitCompletion(state, targets), change, addPages };
}

/** 45: "45 seconds", 90: "1:30 min", 120: "2 minutes" */
const lengthOf = (s: number) => (s < 60 ? `${s} seconds` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s / 60} minutes`);

/** 2000: "2k", 3540: "3.5k" */
export const short = (n: number) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace('.0', '')}k` : String(n));

/** "Start" on the evening's note (/?habits=pushups,plank): only what it offered. The plank's timer is ready; reading alone starts its clock. */
function useFromNote(open: (id: HabitId) => boolean, plank: () => void, read: () => void) {
  const [q, setQ] = useSearchParams();
  const asked = q.get('habits');
  useEffect(() => {
    if (asked === null) return;
    const ids = asked.split(',');
    setQ((was) => (was.delete('habits'), was), { replace: true });
    if (ids.includes('plank') && open('plank')) plank();
    else if (ids.length === 1 && ids[0] === 'read' && open('read')) read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);
}

/** The four everyday things as dials. Tap: type steps or pages, tick push-ups, plank or its timer. */
/** quiet: "Count for yesterday" stands somewhere else. */
export function HabitRow({ size = 44, quiet }: { size?: number; quiet?: boolean }) {
  const v = useVocab();
  const today = useHabits();
  const yesterday = useForYesterday();
  // Steps have no choice: they always go by the calendar date.
  const { day, state, targets, done, change, addPages } = useHabits(yesterday.on ? yesterday.night : null);
  /** A tick, and then back to today. */
  const tick = (patch: HabitPatch) => {
    yesterday.used();
    return change(patch);
  };
  const [sheet, setSheet] = useState<HabitId | null>(null);
  const navigate = useNavigate();
  const read = async () => {
    const book = await currentBook();
    if (!book) return setSheet('read');
    await startReadClock(book.id, Math.max(1, targets.pages - state.pages_read) * PAGE_MIN);
    navigate(`/focus/book/${book.id}`);
  };
  useFromNote((id) => !done[id], () => setSheet('plank'), () => void read());
  const plank = usePlank();
  const { plankS } = useSettings();
  const plankFor = useHabits(plank.day || null);
  const left = useSecondsTo(plank.endsAt);

  const exercising = sheet === 'plank' || plank.endsAt !== null;
  useEffect(() => {
    useExercising.setState({ on: exercising });
    return () => useExercising.setState({ on: false });
  }, [exercising]);

  useEffect(() => {
    if (plank.endsAt === null || left > 0) return;
    plank.stop();
    if (!plankFor.done.plank) void plankFor.change({ plank_done: true }, plank.s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, plank.endsAt]);

  const dials: { id: HabitId; icon: IconName; f: number; label: string; text?: string; say: string; onTap: () => void }[] = [
    { id: 'walk', icon: 'steps', f: today.state.steps / targets.steps, label: short(today.state.steps), say: `${today.state.steps.toLocaleString('en-IN')} of ${targets.steps.toLocaleString('en-IN')} steps`, onTap: () => setSheet('walk') },
    { id: 'pushups', icon: 'gym', f: done.pushups ? 1 : 0, label: v.habitShort.pushups, say: done.pushups ? 'done, tap to undo' : 'tap when done', onTap: () => void tick({ pushups_done: !done.pushups }) },
    { id: 'plank', icon: 'timer', f: done.plank ? 1 : plank.endsAt ? Math.min(0.99, 1 - left / plank.s) : 0, label: v.habitShort.plank, text: plank.endsAt ? String(left) : undefined, say: done.plank ? 'done, tap to undo' : plank.endsAt ? `${left} seconds left` : 'tap when done', onTap: () => (done.plank ? void tick({ plank_done: false }) : setSheet('plank')) },
    { id: 'read', icon: 'book', f: state.pages_read / targets.pages, label: v.habitShort.read, say: `${state.pages_read} of ${targets.pages} pages`, onTap: () => setSheet('read') },
  ];
  return (
    <>
      <div className={css.habits} role="group" aria-label={v.habits}>
        {dials.map((r) => (
          <button key={r.id} type="button" className={css.habit} onClick={r.onTap} aria-label={`${v.habitShort[r.id]}: ${r.say}`} aria-pressed={r.id === 'pushups' ? done.pushups : undefined}>
            <HabitDial icon={r.icon} f={r.f} size={size} text={r.text} />
            <span>{r.label}</span>
          </button>
        ))}
      </div>
      {!quiet && <ForYesterday className={css.forYesterday} />}
      <Sheet open={sheet === 'plank'} title={`Plank, ${plankS === 60 ? 'one minute' : lengthOf(plankS)}`} onClose={() => setSheet(null)}>
        <div className={ui.stack}>
          {plank.endsAt ? (
            <Btn ghost block onClick={plank.stop}>
              Stop the timer, {left} s left
            </Btn>
          ) : (
            <Btn
              ghost
              block
              icon="clock"
              onClick={() => {
                plank.start(day, plankS);
                yesterday.used();
                setSheet(null);
              }}
            >
              {`Start ${plankS === 60 ? '60 seconds' : lengthOf(plankS)}`}
            </Btn>
          )}
          <Btn
            block
            icon="tick"
            onClick={() => {
              plank.stop();
              setSheet(null);
              void tick({ plank_done: true });
            }}
          >
            Done
          </Btn>
          <p className={ui.faint}>{fill(v.ringRule, { n: RULES.fullDay.pts })}</p>
        </div>
      </Sheet>
      <NumberSheet
        open={sheet === 'walk' || sheet === 'read'}
        title={sheet === 'walk' ? 'Steps today' : yesterday.on ? 'Pages yesterday' : 'Pages today'}
        initial={sheet === 'walk' ? today.state.steps : state.pages_read}
        note={fill(v.ringRule, { n: RULES.fullDay.pts })}
        quick={sheet === 'read' ? [1, 5, 10].map((n) => ({ label: `+${n}`, run: () => { yesterday.used(); void addPages(n); } })) : undefined}
        extra={sheet === 'walk' ? <NoStepsNotice /> : undefined}
        onClose={() => setSheet(null)}
        onSave={(n) => void (sheet === 'walk' ? today.change({ steps: n }) : tick({ pages_read: n }))}
      />
    </>
  );
}

function useSecondsTo(at: number | null): number {
  const left = () => (at === null ? 0 : Math.max(0, Math.ceil((at - Date.now()) / 1000)));
  const [n, setN] = useState(left);
  useEffect(() => {
    setN(left());
    if (at === null) return;
    const id = setInterval(() => setN(left()), 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  return at === null ? 1 : n;
}
