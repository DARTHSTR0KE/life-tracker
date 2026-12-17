import { Lock, Check } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/ProgressBar';
import { PlaceholderScreen } from './PlaceholderScreen';
import ui from '../components/ui.module.css';
import { computeStats } from '../data/achievementsRepo';
import { useBalances, useStreakInfo, useTodayKey, useUnlocked } from '../data/hooks';
import { BADGES, nextMilestone, STREAK_MILESTONES } from '../rules/achievements';
import { useVocab } from '../theme/themeStore';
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
    <PlaceholderScreen titleKey="achievements" backTo="/shop" eyebrow={`${unlocked.size} of ${total} unlocked`}>
      {next && (
        <Card label={`Next up · ${next.days}-day ${v.streak} · +${nf(next.pts)} ${v.points}`} highlight>
          <p className={ui.muted}>
            Day {streak} of {next.days}
          </p>
          <ProgressBar value={streak} max={next.days} label="Progress to next milestone" />
        </Card>
      )}

      <Card label={v.milestones}>
        <div className={s.milestones}>
          {STREAK_MILESTONES.map((m) => {
            const got = unlocked.has(m.code);
            return (
              <div key={m.code} className={got ? `${s.milestone} ${s.milestoneOn}` : s.milestone}>
                <span className={s.milestoneDays}>{String(m.days).padStart(3, '0')}</span>
                <span className={s.statLabel}>days</span>
                <span className={ui.faint}>{nf(m.pts)}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card label={v.badgesTitle}>
        {BADGES.map((b) => {
          const got = unlocked.has(b.code);
          if (b.hidden && !got) {
            return (
              <div key={b.code} className={ui.listRow}>
                <Lock size={18} aria-hidden className={s.badgeIcon} />
                <div className={s.grow}>
                  <div>{v.hiddenBadge}</div>
                  <div className={ui.faint}>{v.hiddenBadgeHint}</div>
                </div>
              </div>
            );
          }
          const value = stats ? Math.min(b.value(stats), b.target) : 0;
          return (
            <div key={b.code} className={ui.listRow}>
              {got ? <Check size={18} aria-label="Unlocked" className={s.badgeIconOn} /> : <span className={s.badgeIcon} />}
              <div className={s.grow}>
                <div className={ui.between}>
                  <span>{v.badges[b.code].name}</span>
                  <span className={s.badgePts}>+{nf(b.pts)}</span>
                </div>
                <div className={ui.faint}>
                  {v.badges[b.code].desc}
                  {!got && b.target > 1 ? ` · ${nf(value)} / ${nf(b.target)}` : ''}
                </div>
                {!got && b.target > 1 && <ProgressBar value={value} max={b.target} label={v.badges[b.code].name} />}
              </div>
            </div>
          );
        })}
      </Card>
    </PlaceholderScreen>
  );
}
