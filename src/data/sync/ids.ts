/**
 * Stable ids for rows that must be the same on every device: one habit day per date, one ledger
 * row per award key, one unlock per achievement, the default rewards. Two devices that create the
 * "same" row offline then produce the same id, so sync merges them instead of duplicating.
 * The result is a UUID-shaped string (version 8, "custom"), valid for a Postgres uuid column.
 */
function hash32(s: string, seed: number): number {
  let h = seed ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x5bd1e995);
    h ^= h >>> 15;
  }
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function stableId(namespace: string, key: string): string {
  const s = `${namespace}\u0000${key}`;
  const hex = [0x9e3779b9, 0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f]
    .map((seed) => hash32(s, seed).toString(16).padStart(8, '0'))
    .join('')
    .split('');
  hex[12] = '8'; // version
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16); // RFC variant
  const h = hex.join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

export const ids = {
  habitDay: (day: string) => stableId('habit_day', day),
  ledger: (key: string) => stableId('ledger', key),
  achievement: (code: string) => stableId('achievement', code),
  secret: (code: string) => stableId('secret', code),
  reward: (name: string) => stableId('reward', name),
  dayFact: (day: string, kind: string) => stableId('day_fact', `${day}|${kind}`),
  slip: (taskId: string, day: string) => stableId('slip', `${taskId}|${day}`),
  readingLog: (day: string, bookId: string | null) => stableId('reading_log', `${day}|${bookId ?? ''}`),
};
