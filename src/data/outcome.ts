/** What an action changed: for the card with the reward and for a new badge. */
export interface Outcome {
  pts: number;
  unlocked: string[];
}

export const NOTHING: Outcome = { pts: 0, unlocked: [] };

export function merge(a: Outcome, b: Partial<Outcome>): Outcome {
  return {
    pts: a.pts + (b.pts ?? 0),
    unlocked: [...a.unlocked, ...(b.unlocked ?? [])],
  };
}
