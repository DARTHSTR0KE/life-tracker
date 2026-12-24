import type { BadgeCode } from '../rules/achievements';
import type { IconName } from './Icon';

const ICONS: Record<BadgeCode, IconName> = { comeback: 'again', first_book: 'book', bookworm: 'shelf', million_steps: 'steps', game_finisher: 'pad', clean_desk_20: 'work', do_first_100: 'target', early_bird: 'sun', night_owl_reformed: 'moon', full_week: 'cal_ok' };
/** A streak milestone has the flame. */
export const badgeIcon = (code: string): IconName => ICONS[code as BadgeCode] ?? 'flame';
