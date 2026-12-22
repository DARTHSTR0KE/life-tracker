import { Lock } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { List, ListRow, RowIcon } from '../components/ListRow';
import { LockHero } from '../components/LockHero';
import { Ring } from '../components/Ring';
import { ScreenHeader, SectionTitle } from '../components/ScreenHeader';
import { computeStats } from '../data/achievementsRepo';
import { useBalances, useStreakInfo, useTodayKey, useUnlocked } from '../data/hooks';
import { BADGES, nextMilestone, STREAK_MILESTONES } from '../rules/achievements';
import { useVocab, money, moneyShort } from '../theme/themeStore';
import s from './screens.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');

export function AchievementsScreen() {
  const v = useVocab();
  const unlocked = useUnlocked();
  const day = useTodayKey();
  const { streak } = useStreakInfo(day);
  const { pts } = useBalances(); // re-evaluate stats when the ledger changes
  const stats = useLiveQuery(() => computeStats(), [pts, day]);
  const next = nextMilestone(streak);
  const total = STREAK_MILESTONES.length + BADGES.length;

  return (
    <>
      <ScreenHeader title={v.titles.achievements} backTo="/shop" meta={`${unlocked.size} of ${total}`} />
      {next && (
        <LockHero compact>
          <span className={s.heroEyebrow}>
            Next up · {next.days}-day {v.streak}
          </span>
          <span className={s.heroValue}>
            Day {streak} <small>of {next.days}</small>
          </span>
          <span className={s.heroSub}>
            +{money(v, next.pts)} when you get there
          </span>
        </LockHero>
      )}

      <section className={s.section}>
        <SectionTitle title={v.milestones} />
        <ul className={s.milestones} aria-label={v.milestones} tabIndex={0}>
          {STREAK_MILESTONES.map((m) => {
            const got = unlocked.has(m.code);
            return (
              <li key={m.code} className={s.milestone} aria-label={`${m.days} days${got ? ', unlocked' : ''}`}>
                <Ring state={got ? 'done' : 'progress'} value={got ? 1 : streak / m.days} size={56}>
                  <span className={s.milestoneDays}>{m.days}</span>
                </Ring>
                <span className={s.milestonePts}>{nf(m.pts)}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={s.section}>
        <SectionTitle title={v.badgesTitle} />
        <List label={v.badgesTitle}>
          {BADGES.map((b) => {
            const got = unlocked.has(b.code);
            if (b.hidden && !got) {
              return (
                <ListRow
                  key={b.code}
                  leading={<RowIcon tone="muted"><Lock size={16} aria-hidden /></RowIcon>}
                  title={v.hiddenBadge}
                  sub={v.hiddenBadgeHint}
                />
              );
            }
            const value = stats ? Math.min(b.value(stats), b.target) : 0;
            const counted = !got && b.target > 1;
            return (
              <ListRow
                key={b.code}
                leading={<Ring state={got ? 'done' : 'progress'} value={got ? 1 : value / b.target} size={40} />}
                title={v.badges[b.code].name}
                value={<span className={got ? s.badgePtsOn : s.badgePts}>+{moneyShort(v, b.pts)}</span>}
                sub={`${v.badges[b.code].desc}${counted ? ` · ${nf(value)} / ${nf(b.target)}` : ''}${got ? ' · unlocked' : ''}`}
              />
            );
          })}
        </List>
      </section>
    </>
  );
}
