// Short, soft tones made with Web Audio (no sound files to bundle). Only when Settings → Sounds is on.
// Phase 7: the switch actually plays sounds. Kept gentle: low volume, quick fade, never on loss.

export type Sound = 'tick' | 'reward' | 'unlock';

const NOTES: Record<Sound, readonly [number, number][]> = {
  // [frequency Hz, start offset s]
  tick: [[660, 0]],
  reward: [[523.25, 0], [783.99, 0.09]],
  unlock: [[523.25, 0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.3]],
};

let ctx: AudioContext | null = null;

export function playSound(sound: Sound, on: boolean): void {
  if (!on || typeof window === 'undefined') return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  try {
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [freq, at] of NOTES[sound]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0 + at);
      gain.gain.exponentialRampToValueAtTime(0.08, t0 + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + 0.3);
    }
  } catch {
    /* no audio here: fine */
  }
}

/** Which sound a change in the feedback store calls for (pure, tested). */
export function soundFor(prev: { toastId: number | null; unlocks: number }, next: { toastId: number | null; xp: number; pts: number; unlocks: number }): Sound | null {
  if (next.unlocks > prev.unlocks) return 'unlock';
  if (next.toastId !== null && next.toastId !== prev.toastId) {
    if (next.xp > 0 || next.pts > 0) return next.pts >= 50 ? 'reward' : 'tick';
  }
  return null;
}
