import { create } from 'zustand';
import type { Outcome } from '../data/outcome';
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

interface FeedbackState {
  /** A little secret just tapped; `first` = found for the first time. */
  secret: { id: number; code: string; first: boolean } | null;
  showSecret: (code: string, first: boolean) => void;
  dismissSecret: () => void;
  toast: Toast | null;
  unlockQueue: string[];
  report: (o: Outcome, opts?: { undo?: () => Promise<unknown>; text?: string }) => void;
  /** A short plain message. */
  say: (text: string) => void;
  dismissToast: () => void;
  nextUnlock: () => void;
  scene: Scene | null;
  showScene: (kind: CharacterMoment, vars?: Record<string, string | number>, undo?: () => Promise<unknown>) => void;
  dismissScene: () => void;
}

let seq = 0;

/** UI feedback after an action: reward pop (+ undo), unlock moments, character line. */
export const useFeedback = create<FeedbackState>()((set) => ({
  secret: null,
  showSecret: (code, first) => set({ secret: { id: ++seq, code, first } }),
  dismissSecret: () => set({ secret: null }),
  toast: null,
  unlockQueue: [],
  report: (o, opts) => {
    set((s) => ({
      toast: o.xp !== 0 || o.pts !== 0 || opts?.undo ? { id: ++seq, xp: o.xp, pts: o.pts, undo: opts?.undo, text: opts?.text } : s.toast,
      // Plain words are newer than the card that may still be there.
      scene: opts?.text ? null : s.scene,
      unlockQueue: [...s.unlockQueue, ...o.unlocked],
    }));
  },
  say: (text) => set({ toast: { id: ++seq, xp: 0, pts: 0, text }, scene: null }),
  dismissToast: () => set({ toast: null }),
  nextUnlock: () => set((s) => ({ unlockQueue: s.unlockQueue.slice(1) })),
  scene: null,
  showScene: (kind, vars = {}, undo) => set({ scene: { id: ++seq, kind, vars, undo } }),
  dismissScene: () => set({ scene: null }),
}));

