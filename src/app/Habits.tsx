import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { Btn } from '../components/kit';
import { NumberSheet } from '../components/NumberSheet';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { readPages } from '../data/booksRepo';
import { updateToday, type HabitPatch } from '../data/habitsRepo';
import { useCurrentBook, useHabitDay, useSettings, useStreakInfo, useTodayKey } from '../data/hooks';
import { RULES } from '../rules/config';
import { habitCompletion, type HabitId } from '../rules/habits';
import { habitRing } from '../scenes/dials';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { celebrateHabits, celebratePages } from './moments';
import css from './today.module.css';

const PLANK_S = 60;
/** The plank timer keeps going when you look at another screen. */
const usePlank = create<{ endsAt: number | null; start: () => void; stop: () => void }>()((set) => ({
  endsAt: null,
  start: () => set({ endsAt: Date.now() + PLANK_S * 1000 }),
  stop: () => set({ endsAt: null }),
}));

/** Today's habits and how to change them (same rules, same Undo everywhere). */
export function useHabits() {
  const day = useTodayKey();
  const settings = useSettings();
  const row = useHabitDay(day);
  const book = useCurrentBook();
  const { streak } = useStreakInfo(day);
  const report = useFeedback((s) => s.report);
  const state = row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
  const change = async (patch: HabitPatch) => {
    const prev = Object.fromEntries(Object.keys(patch).map((k) => [k, state[k as keyof HabitPatch]])) as HabitPatch;
    const out = await updateToday(patch);
    const undo = () => updateToday(prev).then(() => undefined);
    report(out, { undo, vars: { streak } });
    void celebrateHabits(state, { ...state, ...patch }, out, undo);
  };
  const addPages = async (n: number) => {
    if (!book) return change({ pages_read: state.pages_read + n });
    const out = await readPages(book.id, n);
    report(out, { vars: { streak } });
    void celebratePages(n, state, { ...state, pages_read: state.pages_read + n }, out);
  };
  return { state, targets: settings.targets, done: habitCompletion(state, settings.targets), change, addPages };
}

const short = (n: number) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1)}k` : String(n));

/** The four everyday things as rings. Tap: type steps or pages, tick push-ups, plank or its timer. */
export function HabitRow({ size = 42 }: { size?: number }) {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const { state, targets, done, change, addPages } = useHabits();
  const [sheet, setSheet] = useState<HabitId | null>(null);
  const plank = usePlank();
  const left = useSecondsTo(plank.endsAt);

  useEffect(() => {
    if (plank.endsAt === null || left > 0) return;
    plank.stop();
    if (!done.plank) void change({ plank_done: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, plank.endsAt]);

  const rings: { id: HabitId; f: number; label: string; say: string; onTap: () => void }[] = [
    { id: 'walk', f: state.steps / targets.steps, label: short(state.steps), say: `${state.steps.toLocaleString('en-IN')} of ${targets.steps.toLocaleString('en-IN')} steps`, onTap: () => setSheet('walk') },
    { id: 'pushups', f: done.pushups ? 1 : 0, label: '', say: done.pushups ? 'done, tap to undo' : 'tap when done', onTap: () => void change({ pushups_done: !done.pushups }) },
    { id: 'plank', f: done.plank ? 1 : plank.endsAt ? 1 - left / PLANK_S : 0, label: plank.endsAt ? String(left) : `${PLANK_S}s`, say: done.plank ? 'done, tap to undo' : plank.endsAt ? `${left} seconds left` : 'tap when done', onTap: () => (done.plank ? void change({ plank_done: false }) : setSheet('plank')) },
    { id: 'read', f: state.pages_read / targets.pages, label: `${state.pages_read}p`, say: `${state.pages_read} of ${targets.pages} pages`, onTap: () => setSheet('read') },
  ];
  return (
    <>
      <div className={css.habits} role="group" aria-label={v.habits}>
        {rings.map((r) => (
          <button key={r.id} type="button" className={css.habit} onClick={r.onTap} aria-label={`${v.habitShort[r.id]}: ${r.say}`} aria-pressed={r.id === 'pushups' ? done.pushups : undefined}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden dangerouslySetInnerHTML={{ __html: habitRing(theme, size, Math.min(1, r.f), r.label) }} />
            <span>{v.habitShort[r.id]}</span>
          </button>
        ))}
      </div>
      <Sheet open={sheet === 'plank'} title="Plank, one minute" onClose={() => setSheet(null)}>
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
                plank.start();
                setSheet(null);
              }}
            >
              Start 60 seconds
            </Btn>
          )}
          <Btn
            block
            icon="tick"
            onClick={() => {
              plank.stop();
              setSheet(null);
              void change({ plank_done: true });
            }}
          >
            Done
          </Btn>
          <p className={ui.faint}>{fill(v.ringRule, { n: RULES.fullDay.pts })}</p>
        </div>
      </Sheet>
      <NumberSheet
        open={sheet === 'walk' || sheet === 'read'}
        title={sheet === 'walk' ? 'Steps today' : 'Pages today'}
        initial={sheet === 'walk' ? state.steps : state.pages_read}
        note={fill(v.ringRule, { n: RULES.fullDay.pts })}
        quick={sheet === 'read' ? [1, 5, 10].map((n) => ({ label: `+${n}`, run: () => void addPages(n) })) : undefined}
        onClose={() => setSheet(null)}
        onSave={(n) => void change(sheet === 'walk' ? { steps: n } : { pages_read: n })}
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
