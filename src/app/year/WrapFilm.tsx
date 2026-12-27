// One picture of the wrap: still, and its film over it as soon as it is there.
import { useEffect, useRef, useState } from 'react';
import { cx } from '../../components/kit';
import { useFilm } from './films';
import css from './year.module.css';

export interface FilmOut {
  still: string;
  /** Null: this one never moves. */
  film: string | null;
  /** The frame the still picture shows (s). */
  stillAt: number;
  /** From the first frame to `until` (or the end), and there it stays. */
  once?: boolean;
  until?: number;
}
/** A film that starts from its first frame shows nothing before; if it doesn't come, the still does. */
const WAIT_MS = 1500;

export function WrapFilm({ out, held, still, className }: { out: FilmOut; held: boolean; still: boolean; className?: string }) {
  const { film, stillAt, once, until } = out;
  const url = useFilm(still ? null : film);
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [late, setLate] = useState(false);
  const plays = !!url && !still;
  useEffect(() => {
    if (!once || still || on) return;
    const id = setTimeout(() => setLate(true), WAIT_MS);
    return () => clearTimeout(id);
  }, [once, still, on]);
  // To its first frame.
  useEffect(() => {
    const v = video.current;
    if (!v || !plays) return;
    const show = () => setOn(true);
    v.addEventListener('seeked', show, { once: true });
    v.currentTime = once ? 0.001 : stillAt;
    return () => v.removeEventListener('seeked', show);
  }, [plays, once, stillAt]);
  useEffect(() => {
    const v = video.current;
    if (!v || !on) return;
    if (held) return v.pause();
    if (!(once && (v.ended || (until !== undefined && v.currentTime >= until)))) void v.play().catch(() => {});
    if (!once || until === undefined) return;
    let frame = 0;
    const look = () => {
      if (v.currentTime >= until) v.pause();
      else frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [on, held, once, until]);
  return (
    <div className={cx(css.film, className)}>
      <img src={out.still} alt="" draggable={false} decoding="async" style={once && !still && !late ? { visibility: 'hidden' } : undefined} />
      {plays && <video ref={video} src={url} muted playsInline loop={!once} preload="auto" disablePictureInPicture tabIndex={-1} style={on ? undefined : { visibility: 'hidden' }} />}
    </div>
  );
}
