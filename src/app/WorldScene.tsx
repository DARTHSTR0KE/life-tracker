import { useCallback, useState } from 'react';
import { findSecret } from '../data/secretsRepo';
import type { Activity } from '../rules/scene';
import { planScene } from '../scenes/plans';
import * as rooms from '../scenes/rooms';
import { SCENE_H } from '../scenes/layers';
import { ScenePlayer } from '../scenes/ScenePlayer';
import { useThemeStore } from '../theme/themeStore';
import { useFeedback } from './feedback';
import type { World } from './useWorld';

interface Props {
  world: World;
  /** Something other than what he is doing now (Shelf: reading, Focus: working). */
  activity?: Activity | 'visit';
  /** Where he stands, as a part of the width. */
  at?: number;
  /** His height in units. */
  h?: number;
  viewH?: number;
  top?: number;
  /** Rooms: which part of the 640 units is at the left edge. */
  left?: number;
  /** Rooms: at the right end of a wide room (laptop). */
  right?: boolean;
  /** No window (Shelf, where the title is). */
  noWindow?: boolean;
  /** A still picture: nothing moves and nothing can be found. */
  quiet?: boolean;
}

export async function tapSecret(code: string): Promise<void> {
  const first = await findSecret(code);
  useFeedback.getState().showSecret(code, first);
}

/** The scene for the moment, with its secrets. */
export function WorldScene({ world, activity = world.activity, at = 0.5, h = 180, viewH, top, left, right, noWindow, quiet }: Props) {
  const theme = useThemeStore((s) => s.theme);
  const cheer = useFeedback((s) => s.cheer);
  const [waved, setWaved] = useState(false);
  const { night, out, hat, spot } = world;
  const planKind = world.plan?.scene ?? null;
  const pair = !!world.plan?.pair;
  // Tall headers show more sky above the picture.
  const up = Math.max(0, -(top ?? SCENE_H - (viewH ?? SCENE_H)));
  const cheering = cheer && activity === 'walk';
  const draw = useCallback(
    (w: number) => {
      const room = { w, left: right ? 640 - w : (left ?? Math.round(320 - w * at)), night, out, photo: out.has('photo_of_the_day'), ...(noWindow ? { windowX: null } : {}) };
      const couple = { cx: w * at, h: h * 1.1, out };
      switch (activity) {
        case 'plan':
          if (planKind) return planScene(planKind, theme, pair, { w, up });
          return rooms.visit(theme, w, { cx: at, h });
        case 'date':
          return rooms.date(theme, w, couple);
        case 'visit':
          return rooms.visit(theme, w, { cx: at, h });
        case 'ready':
          return rooms.date(theme, w, { ...couple, ready: true });
        case 'movie':
          return rooms.movie(theme, w);
        case 'movie_apart':
          return rooms.movieApart(theme, w);
        case 'sleep':
          return rooms.asleep(theme, room);
        case 'work':
          return rooms.working(theme, room);
        case 'game':
          return rooms.gaming(theme, room);
        case 'read':
          return rooms.reading(theme, room);
        default:
          return rooms.home(theme, w, { cx: at, h, night, out, hat, spot, cheer: cheering, spiderWaves: waved, hang: out.has('upside_down'), carWaiting: out.has('getaway_car') });
      }
    },
    [theme, activity, at, h, left, right, noWindow, night, out, hat, spot, cheering, waved, planKind, pair, up],
  );
  const onSecret = useCallback((code: string) => {
    if (code === 'thread_spider') setWaved(true);
    void tapSecret(code);
  }, []);
  return <ScenePlayer draw={draw} viewH={viewH} top={top} onSecret={quiet ? undefined : onSecret} still={quiet} />;
}
