import type { ThemeId } from '../theme/vocabulary';
import type { CharacterId } from './draw';

/** Theme → its two characters (docs/FEATURE-CHARACTERS-V2.md). Ids are internal; the app shows theme words. */
export const CAST: Record<ThemeId, { companion: CharacterId; partner: CharacterId }> = {
  vice: { companion: 'rio', partner: 'mia' },
  firstlight: { companion: 'ash', partner: 'noor' },
  skyline: { companion: 'kai', partner: 'zara' },
  frontier: { companion: 'cole', partner: 'rose' },
};
