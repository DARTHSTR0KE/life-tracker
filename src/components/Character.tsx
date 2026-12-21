import { useMemo } from 'react';
import { characterMarkup, VB_H, VB_W, type CharacterId, type Pose, type PropId } from '../characters/draw';
import './Character.css';

interface Props {
  id: CharacterId;
  pose?: Pose;
  /** What the character holds (pose "hold"). */
  prop?: PropId;
  /** Height in px for the full figure; the width follows (5 : 8). For `avatar`, the circle's size. */
  size?: number;
  /** Flip so a partner faces the companion. */
  mirror?: boolean;
  /** Round head-and-shoulders crop of the idle pose (notifications, pill, widgets). */
  avatar?: boolean;
  /** Read out by screen readers; without it the drawing is decorative. */
  label?: string;
  /** Show the still pose (no blink, breathe or wave), whatever the motion setting. */
  still?: boolean;
  className?: string;
}

/** Head and shoulders: a square around the face, from y 30 to 170. */
const AVATAR_BOX = '30 30 140 140';

/**
 * The vector characters (docs/FEATURE-CHARACTERS-V2.md), drawn from parts as SVG. Animations
 * are CSS (Character.css) and stop under Reduce motion (system setting or the app's own toggle).
 */
export function Character({ id, pose = 'idle', prop, size = 160, mirror = false, avatar = false, label, still = false, className }: Props) {
  const markup = useMemo(() => characterMarkup(id, avatar ? 'idle' : pose, prop), [id, pose, prop, avatar]);
  const w = avatar ? size : Math.round((size * VB_W) / VB_H);
  const classes = ['lt-char', avatar ? 'lt-char-avatar' : '', still ? 'lt-char-still' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <svg
      className={classes}
      width={w}
      height={size}
      viewBox={avatar ? AVATAR_BOX : `0 0 ${VB_W} ${VB_H}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-character={id}
      data-pose={avatar ? 'avatar' : pose}
      style={mirror ? { transform: 'scaleX(-1)' } : undefined}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
