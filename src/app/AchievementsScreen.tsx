import { Icon } from '../components/Icon';
import { useLiveQuery } from 'dexie-react-hooks';
import { List, ListRow } from '../components/ListRow';
import { Bar, cx, Heading } from '../components/kit';
import ui from '../components/ui.module.css';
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
      <ScreenHeader title={v.titles.achievements} backTo="/me" meta={`${unlocked.size} of ${total}`} />
      {next && (
        <div className={s.lead}>
          <Heading as="p" size="hero" className={s.big}>
            Day {streak} <small>of {next.days}</small>
          </Heading>
          <Bar value={streak / next.days} label={`Streak: ${streak} of ${next.days} days`} />
          <p className={ui.faint}>+{money(v, next.pts)} when you get there</p>
        </div>
      )}

      <section className={s.section}>
        <SectionTitle title={v.milestones} />
        <ul className={s.milestones} aria-label={v.milestones} tabIndex={0}>
          {STREAK_MILESTONES.map((m) => {
            const got = unlocked.has(m.code);
            return (
              <li key={m.code} className={s.milestone} aria-label={`${m.days} days${got ? ', unlocked' : ''}`}>
<span className={cx(s.milestoneDays, got && s.got)}>{m.days}</span>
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
                  leading={<span className={s.badge}><Icon name="lock" size={18} /></span>}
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
                leading={<span className={cx(s.badge, got && s.got)}><Icon name={got ? 'tick' : 'star'} size={20} weight={got ? 3 : 2} /></span>}
                progress={counted ? value / b.target : undefined}
                title={v.badges[b.code].name}
                value={<span className={got ? s.badgePtsOn : s.badgePts}>+{moneyShort(v, b.pts)}</span>}
                sub={`${v.badges[b.code].desc}${counted ? `, ${nf(value)} / ${nf(b.target)}` : ''}${got ? ', unlocked' : ''}`}
              />
            );
          })}
        </List>
      </section>
    </>
  );
}
