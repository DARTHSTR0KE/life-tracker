import { useEffect, useMemo, useState } from 'react';
import { Face } from '../characters/Person';
import { Btn, cx, IconBtn } from '../components/kit';
import ui from '../components/ui.module.css';
import { linesFor, momentLines, pickLine, stillToDo } from '../content/messages';
import { useHabitDay, useSettings, useStreakInfo, useTodayKey } from '../data/hooks';
import { achievementPoints } from '../rules/achievements';
import type { HabitId } from '../rules/habits';
import { openingMoment, yesterdayOf } from '../rules/moments';
import { hash } from '../rules/secrets';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { useHabits } from './Habits';
import type { Day } from './useDay';
import { useTaskActions } from './useTaskActions';
import css from './today.module.css';

const LAST_OPEN_KEY = 'lt-last-open';
const SNOOZE_KEY = 'lt-notif-snooze';
const SNOOZE_MIN = 10;
const NUDGE_ORDER: readonly HabitId[] = ['pushups', 'plank', 'read', 'walk'];

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* fine: it may show again */
  }
};

/**
 * Ro's card on Today: good morning, welcome back, quiet hours, a freeze that saved the streak; or,
 * when you tap him, his line with the next small thing you can do right there.
 */
export function RoSays({ d, asked, onClose, onPlan }: { d: Day; asked: boolean; onClose: () => void; onPlan?: () => void }) {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const day = useTodayKey();
  const settings = useSettings();
  const { streak } = useStreakInfo(day);
  const yesterday = useHabitDay(yesterdayOf(d.evening));
  const { done, change, addPages } = useHabits();
  const act = useTaskActions();
  const moment = useFeedback((s) => s.moment);
  const dismissMoment = useFeedback((s) => s.dismissMoment);
  const [lastOpen] = useState(() => read(LAST_OPEN_KEY));
  const [closed, setClosed] = useState(false);
  // It is a new morning when he has slept, not at midnight.
  useEffect(() => write(LAST_OPEN_KEY, d.evening), [d.evening]);

  const moments = closed ? null : openingMoment({ lastOpenDay: lastOpen, today: d.evening, now: d.now, quiet: settings.quietHours, yesterday: yesterday?.status ?? null });
  // The date has changed, but good morning is for when he is up.
  const opening = d.night && moments !== 'quiet' ? null : moments;
  const news = moment && (moment.moment === 'miss' || moment.moment === 'comeback') ? moment : null;
  const next = NUDGE_ORDER.find((h) => !done[h]);
  const quietNow = opening === 'quiet';

  const text = useMemo(() => {
    const seeded = (key: string) => () => (hash(key) % 1000) / 1000;
    const vars = { streak, n: news?.vars.n ?? '', task: next ? v.habitShort[next] : (d.step?.title ?? d.route.now?.title ?? '') };
    if (news) return pickLine(linesFor(theme, news.moment), [], { ...vars, ...news.vars }, seeded(String(news.id)))?.line;
    if (opening) return pickLine(stillToDo(momentLines(theme, opening), done), [], vars, seeded(`${day}-${opening}`))?.line;
    return pickLine(stillToDo(linesFor(theme, vars.task ? 'nudge' : 'full_day'), done), [], vars, seeded(`${day}-${vars.task}`))?.line;
  }, [theme, news, opening, next, done, day, streak, v, d.step?.title, d.route.now?.title]);

  // Quiet hours are a state: the sleeping scene says it. The card only shows when you ask.
  if (!asked && !news && (!opening || quietNow)) return null;

  const close = () => {
    setClosed(true);
    dismissMoment();
    onClose();
  };
  const act1 =
    next === 'pushups' || next === 'plank'
      ? { label: fill(v.doneAction, { x: v.habitShort[next] }), run: () => void change(next === 'plank' ? { plank_done: true } : { pushups_done: true }) }
      : next === 'read'
        ? { label: '+5 pages', run: () => void addPages(5) }
        : d.route.now
          ? { label: 'Start', run: () => void act.start(d.route.now!) }
          : null;
  const title = quietNow ? v.moments.quietTitle : opening === 'welcome_back' ? v.moments.welcomeTitle : null;
  const note = opening === 'welcome_back' ? fill(v.moments.welcomeBonus, { n: achievementPoints('comeback').toLocaleString('en-IN') }) : quietNow ? fill(v.moments.quietSub, { t: settings.quietHours.end }) : null;
  return (
    <section className={cx(ui.card, css.say)} aria-label={`${v.characterName} says`}>
      <div className={css.sayTop}>
        <Face size={44} mood={quietNow ? 'sleep' : news ? 'happy' : 'wink'} />
        <div className={css.sayText}>
          {title && <p>{title}</p>}
          <p>{text}</p>
          {note && <p className={ui.faint}>{note}</p>}
        </div>
        <IconBtn icon="close" label="Close" size={20} onClick={close} />
      </div>
      {!quietNow && (
        <div className={css.sayActions}>
          {onPlan && opening && (
            <Btn
              size="mid"
              onClick={() => {
                setClosed(true);
                onPlan();
              }}
            >
              Plan the day
            </Btn>
          )}
          {act1 && (
            <Btn
              size="mid"
              ghost={!!onPlan && !!opening}
              onClick={() => {
                act1.run();
                close();
              }}
            >
              {act1.label}
            </Btn>
          )}
          {asked && (
            <Btn
              size="mid"
              ghost
              onClick={() => {
                write(SNOOZE_KEY, String(Date.now() + SNOOZE_MIN * 60_000));
                useFeedback.getState().remind(Date.now() + SNOOZE_MIN * 60_000);
                close();
              }}
            >
              {v.remindLater}
            </Btn>
          )}
        </div>
      )}
    </section>
  );
}

/** "Remind me in 10": his line comes back by itself. */
export function useReminderDue(now: Date): boolean {
  const at = useFeedback((s) => s.remindAt) ?? (Number(read(SNOOZE_KEY)) || null);
  return at !== null && now.getTime() >= at && now.getTime() < at + 30 * 60_000;
}
export const clearReminder = () => {
  write(SNOOZE_KEY, '0');
  useFeedback.getState().remind(null);
};
