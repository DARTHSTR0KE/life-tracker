import { Face } from '../characters/Person';
import { chooseTheme } from '../data/theme';
import { useThemeStore } from '../theme/themeStore';
import { THEMES, vocabulary } from '../theme/vocabulary';
import { Icon } from './Icon';
import styles from './ThemePicker.module.css';

/** The three themes, each drawn from its own tokens with Ro's face. */
export function ThemePicker() {
  const theme = useThemeStore((s) => s.theme);
  return (
    <div className={styles.picker} role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button key={t} type="button" role="radio" aria-checked={theme === t} aria-label={vocabulary[t].themeName} className={styles.option} data-preview={t} onClick={() => void chooseTheme(t)}>
          <Face theme={t} size={72} />
          <span className={styles.name}>{vocabulary[t].themeName}</span>
          <span className={styles.mark}>{theme === t ? <Icon name="tick" size={18} weight={3} /> : null}</span>
        </button>
      ))}
    </div>
  );
}
