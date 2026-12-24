// [146] "What got in the way of …?" One tap when something slips; the app does something with the answer
// (rules/slips.ts, docs/FEATURE-WHY-THINGS-SLIP.md § 1). Asked when he closes the day, and right after
// he moves something to another day. Nothing waits for an answer.
import { useState } from 'react';
import { create } from 'zustand';
import { Btn, TextLink } from '../components/kit';
import { CardPage } from '../components/Page';
import { Option, Options } from '../components/rows';
import ui from '../components/ui.module.css';
import { EASIER_ICONS, lessonOf, said, WHY_ICONS, type Lesson } from '../content/mentor';
import { now, today } from '../data/base';
import type { Slip } from '../data/db';
import { answerSlip, mayAskWhy, noteWhy, slipSince } from '../data/slipsRepo';
import { addNote, addTask, BoxFullError } from '../data/tasksRepo';
import { addDays, istClock } from '../rules/day';
import { partOfDay } from '../rules/deck';
import { dur, MENTOR, real } from '../rules/mentor';
import { asksEasier, MORE, SLIP_EASIER, SLIP_REASONS, type SlipEasier, type SlipReason } from '../rules/slips';
import { useFeedback } from './feedback';
import { useMentor, type Mentor } from './mentor/useMentor';
import css from './mentor/mentor.module.css';

export interface Answer {
  reason: SlipReason;
  easier: SlipEasier | null;
  who?: string | null;
}

/** "Ask Meera about the deck": two minutes, on the day the task itself comes back. */
async function askFirst(slip: Slip, who: string): Promise<void> {
  const title = `Ask ${who} about ${said(slip.title).slice(1, -1)}`;
  const day = slip.moved_to && slip.moved_to !== 'someday' ? slip.moved_to : null;
  for (const quadrant of [3, 1, 2] as const) {
    try {
      await addTask({ title, list: slip.list, quadrant, estimate_min: MENTOR.quick, due_date: null, steps: [], plan_day: day });
      return;
    } catch (e) {
      if (!(e instanceof BoxFullError)) throw e;
    }
  }
  await addNote(title);
}

/** The questions about one slip. `onDone`: his answer, or null when he skipped it. */
export function WhyCards({ slip, onDone }: { slip: Slip; onDone: (a: Answer | null) => void }) {
  const [reason, setReason] = useState<SlipReason | null>(null);
  const [asking, setAsking] = useState(false);
  const [who, setWho] = useState('');
  if (asking && reason)
    return (
      <CardPage
        key="who"
        picture="chai"
        say="Who could you ask first?"
        sub={`It goes on your list as two minutes, before ${said(slip.title)}.`}
        back={() => setAsking(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = who.trim();
            if (!name) return;
            void askFirst(slip, name).then(() => onDone({ reason, easier: 'ask_first', who: name }));
          }}
        >
          <input className={ui.input} style={{ marginTop: 14 }} value={who} onChange={(e) => setWho(e.target.value)} placeholder="A name" aria-label="A name" maxLength={40} autoFocus />
          <Btn block size="lg" type="submit" className={css.button} disabled={!who.trim()}>
            Put it on the list
          </Btn>
        </form>
        <div className={css.links}>
          <TextLink onClick={() => onDone({ reason, easier: 'ask_first' })}>I don’t know yet</TextLink>
        </div>
      </CardPage>
    );
  if (reason)
    return (
      <CardPage key="easier" picture="chai" say="What would have made it easier?" sub="Only asked for things that slipped twice." back={() => setReason(null)}>
        <Options>
          {SLIP_EASIER.map((e) => (
            <Option
              key={e.code}
              icon={EASIER_ICONS[e.code]}
              onClick={() => {
                void answerSlip(slip.id, { easier: e.code });
                if (e.code === 'ask_first') setAsking(true);
                else onDone({ reason, easier: e.code });
              }}
            >
              {e.words}
            </Option>
          ))}
        </Options>
        <div className={css.links}>
          <TextLink onClick={() => onDone({ reason, easier: null })}>Skip this</TextLink>
        </div>
      </CardPage>
    );
  return (
    <CardPage key="why" picture="chai" say={`What got in the way of ${said(slip.title)}?`} back={() => onDone(null)}>
      <Options>
        {SLIP_REASONS.map((r) => (
          <Option
            key={r.code}
            icon={WHY_ICONS[r.code]}
            onClick={() => {
              void answerSlip(slip.id, { reason: r.code });
              if (asksEasier(slip)) setReason(r.code);
              else onDone({ reason: r.code, easier: null });
            }}
          >
            {r.words}
          </Option>
        ))}
      </Options>
    </CardPage>
  );
}

/** What comes of it, in his words: with the numbers of the task it is about. */
export function lessonFor(m: Mentor, slip: Slip, a: Answer): Lesson {
  const t = m.d.tasks.find((x) => x.id === slip.task_id);
  const base = t ? { ...m.task(t), more: 1 } : { est: slip.est_min ?? MENTOR.unknown, kind: slip.list, more: 1 };
  return lessonOf(a, { t: said(slip.title), was: dur(real(base, m.past)), now: dur(real({ ...base, more: MORE }, m.past)) });
}

/** The one he is asked about, over any screen. */
export const useAsk = create<{ slip: Slip | null }>()(() => ({ slip: null }));
/** The day his answer belongs to: after midnight still the evening before. */
async function whichDay(): Promise<{ day: string; evening: boolean }> {
  const { hour } = istClock(now());
  const day = await today();
  return { day: hour < 4 ? addDays(day, -1) : day, evening: partOfDay(hour) === 'evening' };
}

/** Right after a move of his: is there something to ask? `since`: the moment before the move. */
export async function askWhy(taskId: string, since: string): Promise<void> {
  const slip = await slipSince(taskId, since);
  if (!slip) return;
  const { day, evening } = await whichDay();
  if (!(await mayAskWhy(day, evening))) return;
  if (evening) await noteWhy(day, 'asked');
  useAsk.setState({ slip });
}
/** The move was undone: the question goes with it. */
export const forgetWhy = (taskId: string) => useAsk.getState().slip?.task_id === taskId && useAsk.setState({ slip: null });

/** In the shell, over whatever he moved it on. */
export function WhyAsk() {
  const slip = useAsk((s) => s.slip);
  return slip && <Asked key={slip.id} slip={slip} />;
}
function Asked({ slip }: { slip: Slip }) {
  const m = useMentor();
  const say = useFeedback((s) => s.say);
  return (
    <WhyCards
      slip={slip}
      onDone={(a) => {
        useAsk.setState({ slip: null });
        // Skip is really the end of it, for today.
        if (!a) void whichDay().then(({ day }) => noteWhy(day, 'skip'));
        else say(lessonFor(m, slip, a).sub);
      }}
    />
  );
}
