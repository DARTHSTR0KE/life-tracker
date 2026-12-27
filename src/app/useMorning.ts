// What the watch left for the morning, one question each, once: a clock nobody stopped, and what slipped
// when he closed the day there (docs/FEATURE-WATCH-INPUT.md § 6 and 10).
import { useLiveQuery } from 'dexie-react-hooks';
import { dropFact } from '../data/factsRepo';
import { useHiddenName } from '../data/hooks';
import { askedInMorning, slipOfNight } from '../data/nightRepo';
import { forgotOn } from '../data/remoteActions';
import { noteWhy } from '../data/slipsRepo';
import { addDays } from '../rules/day';
import type { DeckInput } from '../rules/deck';
import { plainTitle } from '../rules/onlyMine';
import { dur } from '../rules/mentor';
import { useAsk } from './WhySlipped';
import type { Day } from './useDay';

type Question = NonNullable<DeckInput['morning']>[number];

/** Asked once he is up, on the day after. */
export function useMorning(d: Pick<Day, 'day' | 'night'>): readonly Question[] {
  const hidden = useHiddenName();
  const left = useLiveQuery(async () => (d.night ? null : { forgot: await forgotOn(addDays(d.day, -1)), slip: await slipOfNight(d.day) }), [d.day, d.night], null);
  if (!left || d.night) return NONE;
  const name = (t: string) => (hidden === null ? t : plainTitle(t, hidden));
  const { forgot: f, slip } = left;
  return [
    ...(f ? [f.k === 'read' ? { kind: 'forgot' as const, id: 'forgot', title: `Which page of ${name(f.t)}?`, sub: 'You read last night', act: 'say' as const } : { kind: 'forgot' as const, id: 'forgot', title: `${dur(f.min)} of ${name(f.t)}?`, sub: 'The clock ran on last night', act: 'yes' as const }] : []),
    ...(slip ? [{ kind: 'slip' as const, id: 'slip', title: name(slip.title), sub: 'What got in the way yesterday?', act: 'say' as const }] : []),
  ];
}
const NONE: readonly Question[] = [];

/** `right`: he said Yes. Else he opened it: the page to put it right on, or the questions about the slip (null). */
export async function answerMorning(kind: Question['kind'], day: string, right: boolean): Promise<string | null> {
  const eve = addDays(day, -1);
  if (kind === 'slip') {
    const slip = await slipOfNight(day);
    await askedInMorning(day);
    await noteWhy(day, 'asked');
    useAsk.setState({ slip });
    return null;
  }
  const f = await forgotOn(eve);
  await dropFact(eve, 'forgot');
  if (!f || right) return null;
  return f.k === 'read' ? `/shelf/book/${f.of}` : `/shelf/game/${f.of}?time=${f.id}`;
}
