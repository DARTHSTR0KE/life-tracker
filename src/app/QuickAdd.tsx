import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Btn, cx } from '../components/kit';
import ui from '../components/ui.module.css';
import { addNote, addTask, BoxFullError } from '../data/tasksRepo';
import { useSettings, useTodayKey } from '../data/hooks';
import type { Quadrant } from '../rules/config';
import { partnerName } from '../rules/partner';
import { parsePlan, type TypedPlan } from '../rules/planKinds';
import { PlanSheet } from './plans/PlanSheet';
import { parseQuickAdd, quickAddBox } from '../rules/quickAdd';
import { taskView, type TaskView } from '../rules/route';
import type { TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { lastList, rememberList } from './NewTaskSheet';
import { beforeLabel, dueLabel } from './taskLabels';
import { WhenLine } from './WhenPicker';
import css from './quickAdd.module.css';
import { ruleOf } from '../data/settings';

const BOX_ORDER: readonly Quadrant[] = [1, 3, 2, 4];

/** Typing a task in one line: what was understood, what you changed, and saving it. */
export function useQuickAdd(tab: TaskView) {
  const v = useVocab();
  const today = useTodayKey();
  const rule = ruleOf(useSettings());
  const say = useFeedback((s) => s.say);
  const [text, setText] = useState('');
  const [box, setBox] = useState<Quadrant | null>(null);
  const [list, setList] = useState<TaskList>(lastList);
  const [without, setWithout] = useState<ReadonlySet<'day' | 'time' | 'minutes'>>(new Set());
  /** From "When will you pick it up?", when it was not typed. */
  const [tapped, setTapped] = useState<{ day: string | null; time: string | null }>({ day: null, time: null });
  const read = parseQuickAdd(text, new Date(), rule);
  const q = {
    title: read.title,
    day: tapped.day ?? (without.has('day') ? null : read.day),
    time: tapped.time ?? (without.has('time') ? null : read.time),
    minutes: without.has('minutes') ? null : read.minutes,
    by: !!read.by && !without.has('day'),
  };
  const inBox = box ?? quickAddBox(q, today, tab);
  const clear = () => {
    setText('');
    setBox(null);
    setWithout(new Set());
    setTapped({ day: null, time: null });
  };
  return {
    text,
    setText,
    q,
    box: inBox,
    setBox,
    list,
    setList: (l: TaskList) => {
      setList(l);
      rememberList(l);
    },
    today,
    /** The day it would be picked up, as far as is known. */
    pickUp: q.by ? null : (q.day ?? (inBox === 1 || inBox === 3 ? today : null)),
    tap: (p: Partial<typeof tapped>) => setTapped({ ...tapped, ...p }),
    drop: (k: 'day' | 'time' | 'minutes') => {
      setWithout(new Set([...without, k]));
      if (k !== 'minutes') setTapped({ ...tapped, [k]: null });
    },
    clear,
    /** True when it was saved. */
    save: async (): Promise<boolean> => {
      if (!q.title) return false;
      const day = q.day ?? (q.time ? today : null);
      const row = { quadrant: inBox, status: 'open' as const, due_date: q.by ? day : null, plan_day: q.by ? null : day };
      try {
        await addTask({ title: q.title, list, quadrant: inBox, estimate_min: q.minutes, due_date: row.due_date, plan_day: row.plan_day, plan_time: q.time, steps: [] });
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
        say(`${fill(v.boxFull, { box: v.boxes[e.quadrant - 1] })}. Pick another, or keep it as a note.`);
        return false;
      }
      const view = taskView(row, today);
      say(`Added to ${view === 'today' ? 'today' : view === 'week' ? 'this week' : 'someday'}`);
      clear();
      return true;
    },
    keepAsNote: async () => {
      if (!text.trim()) return;
      await addNote(text);
      say('Kept as a note to sort later');
      clear();
    },
  };
}
export type QuickAddState = ReturnType<typeof useQuickAdd>;

/** What was understood, as chips you can change before saving. */
export function QuickAddChips({ a, onMore, onPlan }: { a: QuickAddState; onMore?: () => void; onPlan?: () => void }) {
  const v = useVocab();
  const { q } = a;
  const parts = [
    q.day && { k: 'day' as const, label: q.by && q.day > a.today ? beforeLabel(q.day, a.today) : dueLabel(q.day, a.today) },
    q.time && { k: 'time' as const, label: q.time },
    q.minutes && { k: 'minutes' as const, label: `${q.minutes} min` },
  ].filter((x) => !!x);
  return (
    <>
      {parts.length > 0 && (
        <div className={css.chips}>
          {parts.map((p) => (
            <button key={p.k} type="button" className={cx(ui.small, css.read)} onClick={() => a.drop(p.k)} aria-label={`${p.label}. Tap to remove`}>
              {p.label}
              <Icon name="close" size={14} weight={2.6} />
            </button>
          ))}
        </div>
      )}
      <div className={css.chips} role="radiogroup" aria-label="When">
        {BOX_ORDER.map((b) => (
          <button key={b} type="button" role="radio" aria-checked={a.box === b} className={cx(ui.small, css.pick, a.box === b && css.on)} onClick={() => a.setBox(b)}>
            {v.boxes[b - 1]}
          </button>
        ))}
      </div>
      {q.title && !q.time && !q.by && a.box !== 4 && <WhenLine day={a.pickUp} minutes={q.minutes} onDay={(day) => a.tap({ day })} onTime={(time) => a.tap({ time })} />}
      <div className={css.foot}>
        <div role="radiogroup" aria-label="Work or personal" className={css.lists}>
          {(['work', 'personal'] as const).map((x) => (
            <button key={x} type="button" role="radio" aria-checked={a.list === x} className={cx(css.word, a.list === x && css.wordOn)} onClick={() => a.setList(x)}>
              {x === 'work' ? 'Work' : 'Personal'}
            </button>
          ))}
        </div>
        <button type="button" className={css.word} onClick={() => void a.keepAsNote()}>
          Sort later
        </button>
        {onPlan && (
          <button type="button" className={css.word} onClick={onPlan}>
            As a plan
          </button>
        )}
        {onMore && (
          <button type="button" className={css.word} onClick={onMore}>
            More
          </button>
        )}
      </div>
    </>
  );
}

/** The add bar above the tabs. */
export function QuickAddBar({ tab, focus, onMore }: { tab: TaskView; focus: boolean; onMore: (title: string) => void }) {
  const a = useQuickAdd(tab);
  const input = useRef<HTMLInputElement>(null);
  const settings = useSettings();
  const [plan, setPlan] = useState<TypedPlan | null>(null);
  const typed = parsePlan(a.text, new Date(), partnerName(settings.partnerName), ruleOf(settings));
  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);
  const typing = a.text.trim().length > 0;
  return (
    <>
    {plan && <PlanSheet open typed={plan} onClose={() => setPlan(null)} />}
    <form
      data-quickadd
      className={cx(css.bar, typing && css.open)}
      onSubmit={(e) => {
        e.preventDefault();
        void a.save();
      }}
    >
      {typing && (
        <div className={css.panel}>
          <p className={css.title}>{a.q.title || 'Give it a name'}</p>
          <QuickAddChips
            a={a}
            onPlan={typed ? () => { setPlan(typed); a.clear(); } : undefined}
            onMore={() => {
              onMore(a.q.title);
              a.clear();
            }}
          />
        </div>
      )}
      <div className={cx(ui.big, css.line)}>
        <Icon name="plus" size={22} weight={2.6} />
        <input ref={input} value={a.text} onChange={(e) => a.setText(e.target.value)} placeholder="Add a task, like “gym at 7 tomorrow”" aria-label="Quick add" enterKeyHint="done" autoComplete="off" maxLength={200} />
        {typing && (
          <Btn type="submit" size="mid" disabled={!a.q.title}>
            Add
          </Btn>
        )}
      </div>
    </form>
    </>
  );
}
