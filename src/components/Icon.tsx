import { useThemeStore } from '../theme/themeStore';
import { THEMES } from '../theme/vocabulary';
import { ICONS } from './icons.gen';

export type IconName = keyof typeof ICONS;

/** An icon in the drawing of the world: two tones, bold or thin. Small signs (tick, plus, arrows) are always bold. */
export function Icon({ name, size = 24, filled, bold }: { name: IconName; size?: number; filled?: boolean; /** In thick lines, whatever the world is. */ bold?: boolean }) {
  const world = THEMES.indexOf(useThemeStore((s) => s.theme));
  const drawings: string[] = ICONS[name];
  const paths = (drawings.length === 1 ? drawings[0] : ((filled && drawings[3]) || drawings[bold ? 1 : world])).split('|');
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" style={{ display: 'block', flex: 'none' }} aria-hidden>
      {paths.map((d) => (d[0] === '~' ? <path key={d} d={d.slice(1)} opacity={0.2} /> : <path key={d} d={d} />))}
    </svg>
  );
}
