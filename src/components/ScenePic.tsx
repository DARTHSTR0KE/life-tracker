import { memo, useMemo } from 'react';
import { flat } from '../scenes/layers';
import { planScene, type PlanScene } from '../scenes/plans';
import { useThemeStore } from '../theme/themeStore';

/** The part of each scene that says what it is, for small pictures: x, y and width of the 640. */
const CLOSE: Record<PlanScene, readonly [number, number, number]> = {
  flight: [60, 60, 520],
  train: [130, 60, 440],
  bus: [40, 40, 560],
  car: [40, 110, 540],
  ferry: [80, 70, 500],
  'two-wheeler': [120, 90, 420],
  cinema: [130, 105, 370],
  show: [130, 60, 400],
  dinner: [120, 80, 400],
  friends: [110, 70, 420],
  packing: [60, 60, 540],
  gym: [110, 70, 420],
  wedding: [120, 60, 400],
  'comic-con': [110, 60, 420],
};

const BIG = [60, 40, 540] as const;

/** A plan's scene as one still, small picture. */
export const ScenePic = memo(function ScenePic({ scene, pair = false, w, h, big, className }: { scene: PlanScene; pair?: boolean; w: number; h: number; /** A large card: more of the scene. */ big?: boolean; className?: string }) {
  const theme = useThemeStore((s) => s.theme);
  const html = useMemo(() => ({ __html: flat(planScene(scene, theme, pair)) }), [scene, theme, pair]);
  const [x, y, vw] = big ? BIG : CLOSE[scene];
  return <svg className={className} width={w} height={h} viewBox={`${x} ${y} ${vw} ${Math.round((vw * h) / w)}`} preserveAspectRatio="xMidYMid slice" aria-hidden style={{ display: 'block' }} dangerouslySetInnerHTML={html} />;
});
