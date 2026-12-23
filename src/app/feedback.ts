import { create } from 'zustand';
import type { Moment, Outcome } from '../data/outcome';
import type { CharacterMoment } from '../rules/moments';

/** A character moment on screen (celebration sheet, slide-up card). */
export interface Scene {
  id: number;
  kind: CharacterMoment;
  vars: Record<string, string | number>;
  undo?: () => Promise<unknown>;
}

export interface Toast {
  id: number;
  xp: number;
  pts: number;
  undo?: () => Promise<unknown>;
  /** A plain message instead of points. */
  text?: string;
}

/** Ro cheers this long after a tick. */
const CHEER_MS = 2000;

interface FeedbackState {
  /** He is cheering right now. */
  cheer: boolean;
  /** A little secret just tapped; `first` = found for the first time. */
  secret: { id: number; code: string; first: boolean } | null;
  showSecret: (code: string, first: boolean) => void;
  dismissSecret: () => void;
  /** "Remind me in 10": when his line comes back. */
  remindAt: number | null;
  remind: (at: number | null) => void;
  toast: Toast | null;
  unlockQueue: string[];
  moment: { id: number; moment: Moment; vars: Record<string, string | number> } | null;
  report: (o: Outcome, opts?: { undo?: () => Promise<unknown>; vars?: Record<string, string | number>; text?: string }) => void;
  showMoment: (moment: Moment, vars?: Record<string, string | number>) => void;
  /** A short plain message from Ro. */
  say: (text: string) => void;
  dismissToast: () => void;
  dismissMoment: () => void;
  nextUnlock: () => void;
  scene: Scene | null;
  showScene: (kind: CharacterMoment, vars?: Record<string, string | number>, undo?: () => Promise<unknown>) => void;
  dismissScene: () => void;
}

let seq = 0;
let cheering: ReturnType<typeof setTimeout> | undefined;

/** UI feedback after an action: reward pop (+ undo), unlock moments, character line. */
export const useFeedback = create<FeedbackState>()((set) => ({
  cheer: false,
  secret: null,
  showSecret: (code, first) => set({ secret: { id: ++seq, code, first } }),
  dismissSecret: () => set({ secret: null }),
  remindAt: null,
  remind: (remindAt) => set({ remindAt }),
  toast: null,
  unlockQueue: [],
  moment: null,
  report: (o, opts) => {
    if (o.moment && o.moment !== 'miss') {
      clearTimeout(cheering);
      cheering = setTimeout(() => set({ cheer: false }), CHEER_MS);
      set({ cheer: true });
    }
    set((s) => ({
      toast: o.xp !== 0 || o.pts !== 0 || opts?.undo ? { id: ++seq, xp: o.xp, pts: o.pts, undo: opts?.undo, text: opts?.text } : s.toast,
      unlockQueue: [...s.unlockQueue, ...o.unlocked],
      moment: o.moment ? { id: ++seq, moment: o.moment, vars: { n: o.pts, ...opts?.vars } } : s.moment,
    }));
  },
  showMoment: (moment, vars = {}) => set({ moment: { id: ++seq, moment, vars } }),
  say: (text) => set({ toast: { id: ++seq, xp: 0, pts: 0, text }, scene: null }),
  dismissToast: () => set({ toast: null }),
  dismissMoment: () => set({ moment: null }),
  nextUnlock: () => set((s) => ({ unlockQueue: s.unlockQueue.slice(1) })),
  scene: null,
  showScene: (kind, vars = {}, undo) => set({ scene: { id: ++seq, kind, vars, undo } }),
  dismissScene: () => set({ scene: null }),
}));

/** Something of Ro's is already on screen. */
export const useFeedbackBlocked = (): boolean => useFeedback((s) => !!s.moment);
