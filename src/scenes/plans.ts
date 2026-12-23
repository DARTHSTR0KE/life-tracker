// Every plan scene by name, as in design/plans/scenes.
import type { ThemeId } from '../theme/vocabulary';
import type { Scene } from './layers';
import * as out from './outings';
import type { StageOptions } from './stage';
import * as way from './travel';

const DRAW = {
  flight: way.flight,
  train: way.train,
  bus: way.bus,
  car: way.car,
  ferry: way.ferry,
  'two-wheeler': way.twoWheeler,
  cinema: out.cinema,
  show: out.show,
  dinner: out.dinner,
  friends: out.friends,
  packing: out.packing,
  gym: out.gym,
  wedding: out.wedding,
  'comic-con': out.comicCon,
} as const satisfies Record<string, (t: ThemeId, ar: boolean, o?: StageOptions) => Scene>;

export type PlanScene = keyof typeof DRAW;
export const PLAN_SCENES = Object.keys(DRAW) as PlanScene[];
/** The scene of a plan: Ro alone, or with Ar. */
export const planScene = (kind: PlanScene, t: ThemeId, ar: boolean, o?: StageOptions): Scene => DRAW[kind](t, ar, o);
