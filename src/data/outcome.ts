/** What an action changed: for the card with the reward and for a new badge. */
export interface Outcome {
  xp: number;
  pts: number;
  unlocked: string[];
}

export const NOTHING: Outcome = { xp: 0, pts: 0, unlocked: [] };

export function merge(a: Outcome, b: Partial<Outcome>): Outcome {
  return {
    xp: a.xp + (b.xp ?? 0),
    pts: a.pts + (b.pts ?? 0),
    unlocked: [...a.unlocked, ...(b.unlocked ?? [])],
  };
}
