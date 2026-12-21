import { Palette } from 'lucide-react';
import { CAST } from '../characters/cast';
import { nextTheme, useThemeStore } from '../theme/themeStore';
import { THEMES, vocabulary } from '../theme/vocabulary';
import { Character } from './Character';
import styles from './ThemeToggle.module.css';

/** Theme picker (Settings): all four themes, each with a small preview drawn from its own tokens. */
export function ThemePicker() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  return (
    <div className={styles.picker} role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => {
        const v = vocabulary[t];
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            aria-label={v.themeName}
            className={theme === t ? `${styles.option} ${styles.selected}` : styles.option}
            onClick={() => setTheme(t)}
          >
            <span className={styles.preview} data-preview={t} aria-hidden>
              <span className={styles.previewBar} />
              <span className={styles.previewTitle}>{v.titles.today}</span>
              <span className={styles.previewRow}>
                <span className={styles.previewDot} />
                <span className={styles.previewLine} />
              </span>
              <span className={styles.previewButton}>{v.newTask}</span>
              <span className={styles.previewChar}>
                <Character id={CAST[t].companion} size={64} still />
              </span>
            </span>
            <span className={styles.optionName}>{v.themeName}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Small icon button that moves to the next theme (Today header). */
export function ThemeSwitchButton() {
  const theme = useThemeStore((s) => s.theme);
  const toggle = useThemeStore((s) => s.toggleTheme);
  const other = vocabulary[nextTheme(theme)].themeName;
  return (
    <button type="button" className={styles.iconButton} onClick={toggle} aria-label={`Switch to ${other}`} title={`Switch to ${other}`}>
      <Palette size={20} strokeWidth={1.6} aria-hidden />
    </button>
  );
}
