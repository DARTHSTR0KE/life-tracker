import { useCallback } from 'react';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { chooseTheme } from '../../data/theme';
import { home } from '../../scenes/rooms';
import { ScenePlayer } from '../../scenes/ScenePlayer';
import { useThemeStore } from '../../theme/themeStore';
import { THEMES, vocabulary, type ThemeId } from '../../theme/vocabulary';
import { SwitchRow } from './parts';
import css from './settings.module.css';

const NONE = new Set<string>();
function WorldPicture({ theme }: { theme: ThemeId }) {
  const draw = useCallback((w: number) => home(theme, w, { cx: 0.72, h: 205, night: false, out: NONE }), [theme]);
  return <ScenePlayer draw={draw} viewH={330} top={60} still />;
}

/** The three worlds as pictures, then sounds and movement. */
export function LookPage() {
  const st = useSettings();
  const theme = useThemeStore((s) => s.theme);
  return (
    <>
      <div className={css.worlds} role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button key={t} type="button" role="radio" aria-checked={theme === t} aria-label={vocabulary[t].themeName} className={css.world} data-preview={t} onClick={() => void chooseTheme(t)}>
            <span className={css.worldPic}>
              <WorldPicture theme={t} />
            </span>
            <span className={cx(ui.h, ui.shade, css.worldName)}>{vocabulary[t].themeName}</span>
            {theme === t && (
              <span className={css.worldOn}>
                <Icon name="tick" size={20} weight={3} />
              </span>
            )}
          </button>
        ))}
      </div>
      <SwitchRow label="Sounds" on={st.sounds} onChange={(sounds) => updateSettings({ sounds })} />
      <SwitchRow label="Cute moments" hint="Ro and Ar play on Today" on={st.cuteMoments} onChange={(cuteMoments) => updateSettings({ cuteMoments })} />
      <SwitchRow label="Less motion" on={st.reduceMotion} onChange={(reduceMotion) => updateSettings({ reduceMotion })} />
    </>
  );
}
