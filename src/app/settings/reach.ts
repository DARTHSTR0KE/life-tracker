import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAndroid } from '../../platform/native';
import { phoneReach } from '../../platform/phone';
import { watchStatus } from '../../platform/watch';
import { broken, reachRows, showsItself, type ReachRow } from '../../rules/reach';
import { useOnboarding } from '../onboardingState';
import { pageTo } from './pages';

const SEEN = 'lt-reach-seen';
const NEVER = 'lt-never-sleeping';
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Then the page may come once more.
  }
};
export const saidNever = () => read(NEVER) === '1';
export const sayNever = (on: boolean) => keep(NEVER, on ? '1' : '');

/** look: ask the watch itself, which takes a few seconds. */
export async function lookAtReach(look: boolean): Promise<ReachRow[] | null> {
  const [phone, watch] = await Promise.all([phoneReach(), watchStatus(look)]);
  return phone && reachRows(phone, watch, saidNever());
}

/** The rows, asked again whenever he comes back from Android's settings. */
export function useReach() {
  const [rows, setRows] = useState<ReachRow[] | null>(null);
  const here = useRef(true);
  const check = useCallback(async () => {
    const quick = await lookAtReach(false);
    if (!here.current || !quick) return;
    setRows(quick);
    keep(SEEN, broken(quick).join(' '));
    const sure = await lookAtReach(true);
    if (here.current && sure) setRows(sure);
  }, []);
  useEffect(() => {
    here.current = true;
    void check();
    const seen = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', seen);
    return () => {
      here.current = false;
      document.removeEventListener('visibilitychange', seen);
    };
  }, [check]);
  return { rows, check };
}

/** Opens the page by itself: once after this update, and when something breaks later. Only from Today, never in the middle of something. */
export function useReachOnce() {
  const done = useOnboarding((s) => s.done);
  const navigate = useNavigate();
  useEffect(() => {
    if (!done || !isAndroid()) return;
    let off = false;
    const t = setTimeout(async () => {
      const rows = await lookAtReach(true);
      const seen = read(SEEN);
      if (off || !rows) return;
      const home = window.location.hash.replace(/^#/, '') || '/';
      if (showsItself(seen === null ? null : seen.split(' ').filter(Boolean), rows)) {
        if (home === '/' && document.visibilityState === 'visible') navigate(pageTo('reach'));
      } else keep(SEEN, broken(rows).join(' '));
    }, 4000);
    return () => {
      off = true;
      clearTimeout(t);
    };
  }, [done, navigate]);
}
