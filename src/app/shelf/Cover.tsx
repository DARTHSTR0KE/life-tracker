import { COVER_LOOKS, coverArt, coverLook } from '../../scenes/coverLooks';
import css from './shelf.module.css';

/** A book or game cover, or a small drawn one with its name when there is no picture. */
export function Cover({ item, w }: { item: { title: string; cover_url?: string | null }; w: number }) {
  const h = Math.round(w * 1.42);
  if (item.cover_url) return <img className={css.cover} src={item.cover_url} width={w} height={h} style={{ width: w, height: h }} alt="" loading="lazy" />;
  const look = coverLook(item.title);
  const small = w < 90;
  return (
    <span className={css.cover} style={{ width: w, height: h, background: COVER_LOOKS[look].back }} aria-hidden>
      <svg viewBox="0 0 100 142" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: coverArt(look) }} />
      {[item.title.split(' ')[0], item.title.split(' ').slice(1).join(' ')].map((words, i) => (
        <span key={i} className={css.coverName} style={{ [i ? 'bottom' : 'top']: '6%', fontSize: small ? Math.max(7.5, w * 0.115) : 14 }}>
          {words}
        </span>
      ))}
    </span>
  );
}
