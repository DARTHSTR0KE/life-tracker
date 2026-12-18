import { create } from 'zustand';
import type { Moment, Outcome } from '../data/outcome';

export interface Toast {
  id: number;
  xp: number;
  pts: number;
  undo?: () => Promise<unknown>;
}

interface FeedbackState {
  toast: Toast | null;
  unlockQueue: string[];
  moment: { id: number; moment: Moment; vars: Record<string, string | number> } | null;
  report: (o: Outcome, opts?: { undo?: () => Promise<unknown>; vars?: Record<string, string | number> }) => void;
  showMoment: (moment: Moment, vars?: Record<string, string | number>) => void;
  dismissToast: () => void;
  dismissMoment: () => void;
  nextUnlock: () => void;
}

let seq = 0;

/** UI feedback after an action: reward pop (+ undo), unlock moments, character line. */
export const useFeedback = create<FeedbackState>()((set) => ({
  toast: null,
  unlockQueue: [],
  moment: null,
  report: (o, opts) =>
    set((s) => ({
      toast: o.xp !== 0 || o.pts !== 0 || opts?.undo ? { id: ++seq, xp: o.xp, pts: o.pts, undo: opts?.undo } : s.toast,
      unlockQueue: [...s.unlockQueue, ...o.unlocked],
      moment: o.moment ? { id: ++seq, moment: o.moment, vars: { n: o.pts, ...opts?.vars } } : s.moment,
    })),
  showMoment: (moment, vars = {}) => set({ moment: { id: ++seq, moment, vars } }),
  dismissToast: () => set({ toast: null }),
  dismissMoment: () => set({ moment: null }),
  nextUnlock: () => set((s) => ({ unlockQueue: s.unlockQueue.slice(1) })),
}));
