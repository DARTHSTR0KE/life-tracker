export type Moment = 'morning' | 'nudge' | 'win' | 'full_day' | 'miss' | 'late' | 'evening' | 'comeback';

/** What an action changed, for the reward pop, unlock moments and character line. */
export interface Outcome {
  xp: number;
  pts: number;
  unlocked: string[];
  moment: Moment | null;
}

export const NOTHING: Outcome = { xp: 0, pts: 0, unlocked: [], moment: null };

export function merge(a: Outcome, b: Partial<Outcome>): Outcome {
  return {
    xp: a.xp + (b.xp ?? 0),
    pts: a.pts + (b.pts ?? 0),
    unlocked: [...a.unlocked, ...(b.unlocked ?? [])],
    moment: b.moment ?? a.moment,
  };
}
