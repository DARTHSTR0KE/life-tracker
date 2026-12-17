import { Link } from 'react-router-dom';
import { Card } from '../components/Card';
import { ScreenHeader } from '../components/ScreenHeader';
import { ThemeSwitchButton } from '../components/ThemeToggle';
import { useThemeStore, useVocab } from '../theme/themeStore';
import s from './screens.module.css';

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function TodayScreen() {
  const v = useVocab();
  const theme = useThemeStore((st) => st.theme);
  const levelText = theme === 'firstlight' ? '001' : '1';
  return (
    <>
      <ScreenHeader
        eyebrow={dateFormat.format(new Date())}
        title={v.titles.today}
        aside={
          <>
            <Link to="/achievements" className={s.badge}>
              {v.level} {levelText}
            </Link>
            <ThemeSwitchButton />
          </>
        }
      >
        <div className={s.stats}>
          <div className={s.stat}>
            <span className={s.statValue}>0</span>
            <span className={s.statLabel}>{v.streak}</span>
          </div>
          <div className={s.stat}>
            <span className={s.statValue}>0</span>
            <span className={s.statLabel}>{v.points}</span>
          </div>
          <div className={s.stat}>
            <span className={s.statValue}>0</span>
            <span className={s.statLabel}>{v.freeze}</span>
          </div>
        </div>
      </ScreenHeader>
      <Card label={v.habits} highlight>
        <p className={s.muted}>Your four daily {v.habits.toLowerCase()} will show up here.</p>
      </Card>
      <Card label={v.nav.shop}>
        <p className={s.muted}>Rewards you can claim with your {v.pointsLong} will show up here.</p>
      </Card>
    </>
  );
}
