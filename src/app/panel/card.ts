// What the mentor's card on the pop-up says, and which buttons it has. Pure.
import { backSays, finishOf, longSays, said, SAY } from '../../content/mentor';
import type { ThemeId } from '../../theme/vocabulary';
import { dur, type Enough, type NextAsk } from '../../rules/mentor';

export type CardAct = 'good' | 'stuck' | 'done' | 'came' | 'two' | 'later' | 'show' | 'notToday' | 'break';
export interface MentorCard {
  /** The question stands until he answers; the others only say what is going on. */
  asks: boolean;
  face: 'talk' | 'calm' | 'ring';
  title: string;
  small: string;
  buttons: readonly { act: CardAct; label: string }[];
}
export interface CardInput {
  world: ThemeId;
  stands: { why: NextAsk['why']; id: string | null } | null;
  titleOf: (id: string) => string | null;
  /** The clock: how long it was set, how long he has been at it in one go when that is long, what this round is for. */
  clock: { id: string; planned: number; long: number | null; doing: string | null; enough: Enough | null; quick: boolean } | null;
  /** What is held, the soonest first: "5:10 pm" or "Tomorrow, 11:00 am". */
  held: { id: string; back: string; line: string | null; today: boolean } | null;
  /** The page of the mentor that is open in the big window. */
  page: { what: 'plan' } | { what: 'came'; id: string } | null;
  /** The day is closed: when the next one starts. */
  closed: string | null;
  /** Something else is on: a call, a plan, a task at its time. */
  busy: boolean;
}

/** null: the strip shows what is on. */
export function mentorCard(i: CardInput): MentorCard | null {
  const ask = (title: string, small: string, buttons: MentorCard['buttons']): MentorCard => ({ asks: true, face: 'talk', title, small, buttons });
  const calm = (title: string, small: string): MentorCard => ({ asks: false, face: 'calm', title, small, buttons: [] });
  const { stands, clock, held, page } = i;
  const on = stands?.id ? i.titleOf(stands.id) : null;
  if (stands?.why === 'round' && clock)
    return ask(SAY.round[i.world], clock.long ? longSays(i.world, dur(clock.long)) : `${dur(clock.planned)}${on ? ` on ${said(on)}` : ''}`, [
      ...(clock.long ? [{ act: 'break', label: 'Ten minutes off' } as const] : []),
      { act: 'good', label: 'Keep going' },
      { act: 'done', label: 'It’s done' },
      { act: 'stuck', label: 'I’m stuck' },
      { act: 'came', label: 'Something came up' },
    ]);
  if (stands?.why === 'held' && on)
    return ask(backSays(i.world, said(on)), held?.id === stands.id && held.line ? `You were at: ${held.line}` : 'It is time, as you said', [
      { act: 'two', label: 'Two minutes' },
      { act: 'later', label: 'Later' },
    ]);
  if (stands?.why === 'quiet')
    return ask(SAY.round[i.world], 'Shall we pick one thing?', [
      { act: 'show', label: 'Yes, show me' },
      { act: 'notToday', label: 'Not today' },
    ]);
  if (page?.what === 'plan') return calm('Making the plan', 'The clock shows here once you start');
  if (page?.what === 'came' && i.titleOf(page.id)) return calm(i.titleOf(page.id)!, 'Waiting for a time');
  if (clock)
    return clock.enough || clock.doing
      ? { asks: false, face: 'ring', title: i.titleOf(clock.id) ?? 'The clock is on', small: clock.doing ?? `Enough today: ${finishOf(clock.enough!)}`, buttons: [{ act: 'done', label: clock.quick ? 'Done' : 'It’s done' }, { act: 'came', label: 'Something came up' }] }
      : null;
  if (i.closed) return calm('That was the day', i.closed);
  if (held?.today && !i.busy && i.titleOf(held.id)) return calm(`I’m holding ${said(i.titleOf(held.id)!)}`, held.back);
  return null;
}
/** Two next to each other; the odd one goes across. */
export const rowsOf = (c: Pick<MentorCard, 'buttons'>): 0 | 1 | 2 | 3 => Math.ceil(c.buttons.length / 2) as 0 | 1 | 2 | 3;
