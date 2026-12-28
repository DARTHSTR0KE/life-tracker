// How a finished book or game was, in two taps, and what fits tonight by it (docs/FEATURE-ROUND-4.md § 17).
export const MOODS = ['light', 'tense', 'warm', 'sad', 'strange'] as const;
export const PACES = ['slow', 'steady', 'fast'] as const;
export type Mood = (typeof MOODS)[number];
export type Pace = (typeof PACES)[number];
export const MOOD_WORDS: Record<Mood, string> = { light: 'Light', tense: 'Tense', warm: 'Warm', sad: 'Sad', strange: 'Strange' };
export const PACE_WORDS: Record<Pace, string> = { slow: 'Slow', steady: 'Steady', fast: 'Fast' };
