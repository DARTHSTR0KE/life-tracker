import { useMemo } from 'react';
import { framePixels, SPRITE_SIZE, stillFrameName, type CharacterId, type CharacterMode } from '../content/sprites';

interface Props {
  character: CharacterId;
  mode?: CharacterMode;
  /** Whole numbers only (×2 avatars, ×3 widgets, ×4 screens, ×8 hero), so pixels stay sharp. */
  scale?: 2 | 3 | 4 | 8;
  label?: string;
}

/**
 * A pixel character drawn from design/characters/sprites.json as SVG rects (no smoothing).
 * Phase 3 shows the still frame of each mode; Phase 7 adds the animation and timings.
 */
export function PixelCharacter({ character, mode = 'idle', scale = 2, label }: Props) {
  const pixels = useMemo(() => framePixels(character, stillFrameName(mode)), [character, mode]);
  const { w, h } = SPRITE_SIZE;
  return (
    <svg
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ display: 'block', imageRendering: 'pixelated' }}
    >
      {pixels.map((p) => (
        <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={1} height={1} fill={p.color} />
      ))}
    </svg>
  );
}
