import { memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../components/kit';
import { isLoop, SCENE_H, street, streetWidth, WALK_VIEW, type Layer, type Scene } from './layers';
import css from './scene.module.css';

interface Props {
  /** Draws the scene for a width in units. Keep it stable (useCallback): it is redrawn when it changes. */
  draw: (w: number) => Scene;
  /** How many units high the picture is, and where its top edge is. The street is at 360. */
  viewH?: number;
  top?: number;
  onSecret?: (code: string) => void;
  /** Nothing moves (small pictures on the laptop). */
  still?: boolean;
}

const html = (svg: string) => ({ __html: svg });

function LayerView({ l, w, top, viewH, onSecret }: { l: Layer; w: number; top: number; viewH: number; onSecret?: (code: string) => void }) {
  const tap = l.secret && onSecret ? () => onSecret(l.secret!) : undefined;
  const cls = cx(css.layer, l.move && css.moving, l.move && l.move !== 'walk' && css[l.move], tap && css.secret, !!l.rest && css.rest);
  const time = { ...(l.rest ? { '--rest': l.rest } : {}), ...(l.laps ? { '--laps': l.laps } : {}), ...(l.seconds ? { animationDuration: `${l.seconds}s` } : {}), ...(l.delay ? { animationDelay: `-${l.delay}s` } : {}), ...(l.opacity !== undefined ? { opacity: l.opacity } : {}) } as CSSProperties;
  const [x, y, bw, bh] = isLoop(l) ? [0, top, streetWidth(l, w), viewH] : (l.box ?? [0, top, w, viewH]);
  const place: CSSProperties = { left: `calc(var(--u) * ${x})`, top: `calc(var(--u) * ${y - top})`, width: `calc(var(--u) * ${bw})`, height: `calc(var(--u) * ${bh})` };
  if (l.frames)
    return (
      <div className={cx(css.walk, tap && css.secret)} style={place} onClick={tap} data-secret={tap && l.secret}>
        <div className={css.strip}>
          {l.frames.map((f, i) => (
            <svg key={i} viewBox={WALK_VIEW} dangerouslySetInnerHTML={html(f)} />
          ))}
        </div>
      </div>
    );
  return <svg className={cls} style={{ ...place, ...time }} viewBox={`${x} ${y} ${bw} ${bh}`} onClick={tap} data-secret={tap && l.secret} dangerouslySetInnerHTML={html(isLoop(l) ? street(l, w) : l.svg)} />;
}

/**
 * Plays a scene in the box around it. Every layer is its own flat picture, so the browser only
 * slides, turns or fades finished images. All drawings are our own code: no outside HTML.
 */
export const ScenePlayer = memo(function ScenePlayer({ draw, viewH = SCENE_H, top = SCENE_H - viewH, onSecret, still }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ u: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const u = h / viewH || 0;
      // Whole tens of units, so a scrollbar or a pixel of resizing doesn't redraw everything.
      setSize((s) => {
        const next = { u, w: u ? Math.ceil(w / u / 10) * 10 : Math.round((390 / 250) * viewH) };
        return s && s.u === next.u && s.w === next.w ? s : next;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewH]);
  const w = size?.w;
  const scene = useMemo(() => (w ? draw(w) : null), [draw, w]);
  return (
    <div ref={box} className={cx(css.scene, still && css.still)} style={{ '--u': `${size?.u ?? 0}px`, '--w': w ?? 0 } as CSSProperties} aria-hidden>
      {scene?.layers.map((l, i) => <LayerView key={i} l={l} w={scene.w} top={top} viewH={viewH} onSecret={onSecret} />)}
    </div>
  );
});
