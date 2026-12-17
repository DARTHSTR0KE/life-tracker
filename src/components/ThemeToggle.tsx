import { Palette } from 'lucide-react';
import { useThemeStore } from '../theme/themeStore';
import { THEMES, vocabulary } from '../theme/vocabulary';
import styles from './ThemeToggle.module.css';

/** Full two-option picker (Settings). */
export function ThemePicker() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  return (
    <div className={styles.picker} role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          className={theme === t ? `${styles.option} ${styles.selected}` : styles.option}
          onClick={() => setTheme(t)}
        >
          {vocabulary[t].themeName}
        </button>
      ))}
    </div>
  );
}

/** Small icon button that swaps to the other theme (Today header). */
export function ThemeSwitchButton() {
  const theme = useThemeStore((s) => s.theme);
  const toggle = useThemeStore((s) => s.toggleTheme);
  const other = vocabulary[theme === 'vice' ? 'firstlight' : 'vice'].themeName;
  return (
    <button type="button" className={styles.iconButton} onClick={toggle} aria-label={`Switch to ${other}`} title={`Switch to ${other}`}>
      <Palette size={20} strokeWidth={1.6} aria-hidden />
    </button>
  );
}
