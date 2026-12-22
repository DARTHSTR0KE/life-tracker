import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { updateSettings } from '../data/base';
import { useSettings, useStreakInfo, useTodayKey } from '../data/hooks';
import {
  EVERYDAY_STYLES,
  FESTIVALS,
  OCCASION_STYLES,
  iconAsset,
  iconFor,
  iconId,
  type AppIconSettings,
  type EverydayStyle,
  type Festival,
  type IconId,
} from '../rules/appIcon';
import { iconUrl, isAndroid } from '../platform/appIcon';
import { useThemeStore } from '../theme/themeStore';
import { THEMES } from '../theme/vocabulary';
import a from './appIcon.module.css';
import s from './screens.module.css';

const STYLE_NAME: Record<EverydayStyle, string> = { ring: 'Ring', companion: 'Character', monogram: 'Monogram' };
const FESTIVAL_NAME: Record<Festival, string> = { diwali: 'Diwali', holi: 'Holi', xmas: 'Christmas (24–25 Dec)', newyear: 'New Year (31 Dec–1 Jan)' };
const OCCASION_NAME: Record<string, string> = {
  date: 'Date day (heart)',
  couple: 'Date day (both of you)',
  movie: 'Movie night',
  bday: 'Partner’s birthday',
  friend: 'Friend’s birthday',
  anniv: 'Anniversary',
  streak: 'Streak milestone',
  diwali: 'Diwali',
  holi: 'Holi',
  xmas: 'Christmas',
  newyear: 'New Year',
};
const MODES: { value: AppIconSettings['mode']; label: string; hint: string }[] = [
  { value: 'theme', label: 'Follow my theme', hint: 'Changes when you change the theme' },
  { value: 'fixed', label: 'Keep one', hint: 'The icon you tap below' },
  { value: 'daily', label: 'Surprise me daily', hint: 'A different one each day from the ones you tick' },
];
const THEME_NAME: Record<string, string> = { vice: 'Vice Nights', firstlight: 'First Light', skyline: 'Skyline', frontier: 'Frontier' };
const label = (id: IconId) => {
  const [style, theme] = id.split('-');
  return `${STYLE_NAME[style as EverydayStyle] ?? OCCASION_NAME[style]}, ${THEME_NAME[theme]}`;
};

function Switch({ on, label: name, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} className={on ? `${s.switch} ${s.switchOn}` : s.switch} onClick={() => onChange(!on)}>
      <span className={s.knob} />
      <span className={s.switchWord} aria-hidden>
        {on ? 'On' : 'Off'}
      </span>
    </button>
  );
}

/** Settings → Look → App icon (docs/FEATURE-APP-ICONS.md). */
export function AppIconGroup() {
  const all = useSettings();
  const ic = all.appIcon;
  const theme = useThemeStore((st) => st.theme);
  const day = useTodayKey();
  const { streak } = useStreakInfo(day);
  const set = (patch: Partial<AppIconSettings>) => updateSettings({ appIcon: { ...ic, ...patch } });
  const today = iconFor({ now: Date.now(), day, theme, settings: ic, streak, special: {} });

  const tap = (id: IconId) => {
    if (ic.mode === 'daily') set({ mix: ic.mix.includes(id) ? ic.mix.filter((x) => x !== id) : [...ic.mix, id] });
    else set({ mode: 'fixed', fixed: id });
  };
  const selected = (id: IconId) => (ic.mode === 'daily' ? ic.mix.includes(id) : ic.mode === 'fixed' ? ic.fixed === id : id === iconId(ic.style, theme));
  const grid = (styles: readonly string[]) => (
    <div className={a.grid} role="group">
      {styles.flatMap((st) =>
        THEMES.map((t) => {
          const id = `${st}-${t}` as IconId;
          const on = selected(id);
          return (
            <button
              key={id}
              type="button"
              className={`${a.cell} ${on ? a.on : ''} ${ic.mode === 'daily' && !on ? a.off : ''}`}
              onClick={() => tap(id)}
              aria-label={label(id)}
              {...(ic.mode === 'daily' ? { role: 'checkbox', 'aria-checked': on } : { 'aria-pressed': on })}
            >
              <img src={iconUrl(iconAsset(id, day, true))} alt="" loading="lazy" width={64} height={64} />
              {ic.mode === 'daily' && on && (
                <span className={a.tick} aria-hidden>
                  ✓
                </span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );

  return (
    <>
      <div className={a.now}>
        <img src={iconUrl(iconAsset(today, day))} alt="" width={56} height={56} />
        <div>
          <div>App icon today</div>
          <div className={ui.faint}>{label(today)}</div>
        </div>
      </div>
      <div className={a.modes} role="radiogroup" aria-label="App icon">
        {MODES.map((m) => (
          <button key={m.value} type="button" role="radio" aria-checked={ic.mode === m.value} className={`${a.mode} ${ic.mode === m.value ? a.modeOn : ''}`} onClick={() => set({ mode: m.value })}>
            <span className={a.modeTitle}>{m.label}</span>
            <span className={a.modeHint}>{m.hint}</span>
          </button>
        ))}
      </div>
      {ic.mode === 'theme' && (
        <Segmented<EverydayStyle> label="Icon style" small value={ic.style} onChange={(style) => set({ style })} options={EVERYDAY_STYLES.map((v) => ({ value: v, label: STYLE_NAME[v] }))} />
      )}
      {ic.mode === 'daily' && isAndroid() && !ic.shortcutNoteSeen && (
        <div className={a.note} role="note">
          <span>On some Samsung home screens, the Life Tracker shortcut can move or disappear when the icon changes. If it does, add it again from the apps screen. The icon only changes while the app is closed, at most once a day.</span>
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => set({ shortcutNoteSeen: true })}>
            Got it
          </button>
        </div>
      )}
      <p className={ui.faint}>
        {ic.mode === 'daily'
          ? `Tick the icons for the mix (${ic.mix.length} ticked). A different one each day, never the same two days running.`
          : ic.mode === 'fixed'
            ? 'Tap an icon to keep it.'
            : 'Changes with your theme. Tap any icon below to keep that one instead.'}
      </p>
      <h3 className={a.sub}>Everyday</h3>
      {grid(EVERYDAY_STYLES)}
      <h3 className={a.sub}>Occasions</h3>
      {grid(OCCASION_STYLES)}

      <div className={s.settingRow}>
        <div className={s.grow}>
          <div>Occasion icons</div>
          <div className={ui.faint}>On special days the occasion icon wins: anniversaries, streak milestones, ticked festivals, and date days, movie nights and birthdays once those arrive. The next day it goes back.</div>
        </div>
        <Switch on={ic.occasions} label="Occasion icons" onChange={(occasions) => set({ occasions })} />
      </div>
      {ic.occasions && (
        <>
          <span className={ui.label}>Date day icon</span>
          <Segmented<AppIconSettings['dateIcon']>
            label="Date day icon"
            small
            value={ic.dateIcon}
            onChange={(dateIcon) => set({ dateIcon })}
            options={[
              { value: 'couple', label: 'Both of you' },
              { value: 'date', label: 'Just the heart' },
            ]}
          />
          <span className={ui.label}>Festivals</span>
          <div className={ui.chips}>
            {FESTIVALS.map((f) => {
              const on = ic.festivals.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  className={on ? `${ui.chip} ${ui.chipOn}` : ui.chip}
                  onClick={() => set({ festivals: on ? ic.festivals.filter((x) => x !== f) : [...ic.festivals, f] })}
                >
                  {FESTIVAL_NAME[f]}
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
