import { useEffect, useState } from 'react';
import { cx } from '../../components/kit';
import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { chooseLook, chooseTheme } from '../../data/theme';
import { autostartEnabled, isDesktop, setAutostart } from '../../platform/desktop';
import type { LightMode } from '../../rules/sun';
import { stillOf } from '../../scenes/pictures';
import { useLight } from '../../theme/light';
import { useThemeStore } from '../../theme/themeStore';
import { useWide } from '../../theme/useWide';
import { THEMES, vocabulary } from '../../theme/vocabulary';
import { Group, More, Part, PickRow, SwitchRow } from './parts';
import css from './settings.module.css';

const LIGHTS: { value: LightMode; label: string }[] = [
  { value: 'sun', label: 'Follows the sun' },
  { value: 'day', label: 'Always day' },
  { value: 'night', label: 'Always night' },
];

/** The Windows app: the pop-up opens by itself after a restart. */
export function StartsWithWindows() {
  const [auto, setAuto] = useState<boolean | null>(null);
  useEffect(() => {
    void autostartEnabled().then(setAuto, () => setAuto(false));
  }, []);
  return (
    <SwitchRow
      label="The pop-up starts with Windows"
      on={auto === true}
      onChange={async (on) => {
        await setAutostart(on);
        setAuto(await autostartEnabled());
      }}
    />
  );
}

/** The three worlds as pictures, day and night, what moves and what makes a sound. */
export function LookPage() {
  const st = useSettings();
  const { theme, light: mode, moves, big } = useThemeStore();
  const light = useLight();
  const wide = useWide();
  return (
    <>
      <Part title="World">
        <div className={css.worlds} role="radiogroup" aria-label="World">
          {THEMES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={theme === t} className={css.world} onClick={() => void chooseTheme(t)}>
              <span className={cx(css.worldPic, theme === t && css.worldOn)}>
                <img src={stillOf('phone', t, light, 'walk')} alt="" />
              </span>
              {vocabulary[t].themeName}
            </button>
          ))}
        </div>
      </Part>
      <Group label="More about the look">
        <PickRow label="Day and night" value={mode} options={LIGHTS} onChange={(l) => void chooseLook({ light: l })} />
        <SwitchRow label="Pictures move" hint="For 30 seconds, then they rest" on={moves} onChange={(picturesMove) => void chooseLook({ picturesMove })} />
        <SwitchRow label="Little secrets" on={st.secrets} onChange={(secrets) => updateSettings({ secrets })} />
        <SwitchRow label="Sounds" hint="A small one when you finish" on={st.sounds} onChange={(sounds) => updateSettings({ sounds })} />
        {/* A browser on a laptop has its own way to make everything bigger. */}
        {(!wide || isDesktop()) && <SwitchRow label="Bigger words" on={big} onChange={(bigWords) => void chooseLook({ bigWords })} />}
        {isDesktop() && <StartsWithWindows />}
        <More>
          <SwitchRow label="Less motion" hint="Nothing slides or bounces" on={st.reduceMotion} onChange={(reduceMotion) => updateSettings({ reduceMotion })} />
        </More>
      </Group>
    </>
  );
}
