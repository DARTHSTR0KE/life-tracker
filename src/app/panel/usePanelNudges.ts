import { useEffect, useRef } from 'react';
import { breakLines, linesFor, pickLine } from '../../content/messages';
import type { Settings } from '../../data/settings';
import { isQuietHours, nudgeAllowed, type PanelNow, type WorkDay } from '../../rules/panel';
import { isDesktop, notify } from '../../platform/desktop';
import { useHabitDay, usePlans, useSpecialDays, useTargets } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { RULES } from '../../rules/config';
import { eveningText } from '../../rules/evening';
import { habitCompletion, HABITS } from '../../rules/habits';
import { noNudgeSpans } from '../../rules/planTime';
import { flagsFor, movieNightPause } from '../../rules/specialDays';
import { asleepAt } from '../../rules/myDay';
import { eveningSaid, pausedUntil, recordEvening, recordNudge, sentOn } from '../../platform/nudgeLog';
import { useThemeStore, useVocab } from '../../theme/themeStore';
import { useEvening } from '../useEvening';

const OPEN_GRACE_MIN = 15;

interface Input {
  now: Date;
  day: string;
  settings: Settings;
  item: PanelNow<unknown, unknown> | null;
  title: string;
  stepTitle: string | null;
  work: WorkDay;
  breakDue: boolean;
  contMin: number;
  /** When the current continuous focus run started (ms), null when no focus is running. */
  runStart: number | null;
}

/**
 * Windows toasts from the panel: a nudge about NOW (work tasks during work hours, habits in the
 * evening), at most every 90 min, capped per day by nudge style, never in quiet hours or while
 * paused from the tray; and one break reminder per continuous focus run. Desktop app only.
 */
export function usePanelNudges(i: Input): void {
  const theme = useThemeStore((st) => st.theme);
  const v = useVocab();
  const breakSentFor = useRef<number | null>(null);
  // No nudge in the first minutes after the panel opens: it is on screen already.
  const openedAt = useRef(Date.now());
  const minute = Math.floor(i.now.getTime() / 60_000);
  // Date days: no nudges all day. Movie nights: none for 3 hours after "Start movie night".
  const specialDays = useSpecialDays();
  const quietDay = flagsFor(specialDays, i.day).dateDay;
  const plans = usePlans();
  const moviePause = movieNightPause(specialDays, i.now.getTime());
  const evenings = useEvening();
  const row = useHabitDay(evenings[0]?.day ?? i.day);
  const targets = useTargets(evenings[0]?.day ?? i.day);

  useEffect(() => {
    if (!isDesktop()) return;
    const t = i.now;

    // Break reminder: once per run, as a suggestion only.
    if (i.breakDue && i.runStart !== null && breakSentFor.current !== i.runStart) {
      breakSentFor.current = i.runStart;
      if (!isQuietHours(t, i.settings.quietHours)) {
        const p = pickLine(breakLines(theme), [], { n: i.contMin });
        if (p) void notify(v.characterName, p.line);
      }
      return;
    }

    // Once in the evening: what is still open today. Not a nudge, so it doesn't count as one.
    const evening = evenings[0];
    if (evening && t.getTime() >= evening.at && !eveningSaid(evening.day)) {
      const done = habitCompletion(row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 }, targets);
      const words = eveningText(evening, HABITS.filter((h) => !done[h]).map((h) => v.habitShort[h]));
      recordEvening(evening.day);
      if (words) void notify(words.title, words.body);
      return;
    }

    // Asleep is asleep, also with quiet hours switched off.
    // Travelling, at a wedding or a show: no nudges either.
    const busy = noNudgeSpans(plans, t.getTime(), ruleOf(i.settings)).some((s) => s.from <= t.getTime());
    const near = evenings.some((e) => Math.abs(e.at - t.getTime()) < RULES.nudges.minGapMin * 60_000);
    if (quietDay || busy || near || (i.settings.myDay && asleepAt(t, i.settings.myDay))) return;
    if (!i.item || t.getTime() - openedAt.current < OPEN_GRACE_MIN * 60_000) return;
    const fits = i.item.kind === 'task' ? i.work.phase === 'during' : i.work.phase === 'after' || i.work.phase === 'off';
    if (!fits) return;
    const ok = nudgeAllowed({
      now: t,
      style: i.settings.nudgeStyle,
      sentToday: sentOn(i.day),
      quiet: i.settings.quietHours,
      pausedUntil: Math.max(pausedUntil() ?? 0, moviePause ?? 0) || null,
    });
    if (!ok) return;
    const p = pickLine(linesFor(theme, 'nudge'), [], { task: i.stepTitle ?? i.title, streak: '' });
    if (!p) return;
    recordNudge(i.day, t);
    void notify(v.characterName, p.line);
    // Checked once a minute; the inputs below are what can change the decision.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minute, i.breakDue, i.runStart, i.item?.kind, i.title]);
}
