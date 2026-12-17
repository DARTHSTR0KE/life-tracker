import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Card } from '../components/Card';
import { ThemePicker } from '../components/ThemeToggle';
import { useVocab } from '../theme/themeStore';
import { PlaceholderScreen } from './PlaceholderScreen';
import s from './screens.module.css';

export function BooksScreen() {
  return <PlaceholderScreen titleKey="books" message="Your current book, today's pages and reading list will show up here." />;
}

export function GamesScreen() {
  return <PlaceholderScreen titleKey="games" message="What you're playing now and your backlog will show up here." />;
}

export function ShopScreen() {
  const v = useVocab();
  return (
    <PlaceholderScreen titleKey="shop" message={`Spend your ${v.pointsLong} on real rewards and power-ups here.`}>
      <Card>
        <Link to="/achievements" className={s.linkRow}>
          {v.titles.achievements}
          <ChevronRight size={20} strokeWidth={1.6} aria-hidden />
        </Link>
        <Link to="/settings" className={s.linkRow}>
          {v.titles.settings}
          <ChevronRight size={20} strokeWidth={1.6} aria-hidden />
        </Link>
      </Card>
    </PlaceholderScreen>
  );
}

export function AchievementsScreen() {
  const v = useVocab();
  return (
    <PlaceholderScreen
      titleKey="achievements"
      backTo="/shop"
      message={`${v.streak[0].toUpperCase()}${v.streak.slice(1)} milestones and badges will show up here.`}
    />
  );
}

export function SettingsScreen() {
  return (
    <PlaceholderScreen titleKey="settings" backTo="/shop" message="More settings arrive soon.">
      <Card label="Theme" highlight>
        <ThemePicker />
      </Card>
      <p className={s.footer}>
        Personal, non-commercial project. Not affiliated with or endorsed by any game publisher. Theme styles are inspired
        by, not taken from, the games they reference.
      </p>
    </PlaceholderScreen>
  );
}
