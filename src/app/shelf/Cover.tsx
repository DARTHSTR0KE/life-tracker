import { useState } from 'react';
import { COVER_H, COVER_LOOKS, COVER_W, coverLines, coverLook } from '../../scenes/coverLooks';
import css from './shelf.module.css';

/** A book or game cover, or a small drawn one with its name when there is no picture. */
export function Cover({ item, w, look: drawn }: { item: { title: string; cover_url?: string | null }; w: number; /** Which drawing, instead of the one its name gives it. */ look?: number }) {
  const h = Math.round((w * COVER_H) / COVER_W);
  // Offline, or the picture is gone: the drawn one.
  const [broken, setBroken] = useState<string | null>(null);
  if (item.cover_url && item.cover_url !== broken) return <img className={css.cover} src={item.cover_url} onError={() => setBroken(item.cover_url!)} width={w} height={h} style={{ width: w, height: h }} alt="" loading="lazy" referrerPolicy="no-referrer" />;
  const look = COVER_LOOKS[drawn ?? coverLook(item.title)];
  return (
    <svg className={css.cover} width={w} height={h} viewBox={`0 0 ${COVER_W} ${COVER_H}`} aria-hidden>
      <rect width={COVER_W} height={COVER_H} fill={look.back} />
      <g dangerouslySetInnerHTML={{ __html: look.art }} />
      {coverLines(item.title).map((line, i) => (
        <text key={i} x={9} y={22 + i * 16} fill={look.ink}>
          {line}
        </text>
      ))}
    </svg>
  );
}
