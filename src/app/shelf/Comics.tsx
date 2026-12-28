// "New chapters": the card on the Shelf, and the rows on it and on the whole shelf.
import { Link } from 'react-router-dom';
import { Btn, cx, Heading, TextLink } from '../../components/kit';
import { Card } from '../../components/Page';
import ui from '../../components/ui.module.css';
import type { Series } from '../../data/db';
import { canRead, nextName, seriesLine } from '../../rules/comics';
import { ForYesterday } from '../ForYesterday';
import { Cover } from './Cover';
import { comicPath, type Comics } from './useComics';
import css from './shelf.module.css';

const ROWS = 3;

export function ComicRows({ list, c, w, line = (s) => seriesLine(s, c.day) }: { list: readonly Series[]; c: Comics; w: number; line?: (s: Series) => string }) {
  return (
    <ul className={cx(css.rows, css.many, css.comics)}>
      {list.map((s) => (
        <li key={s.id} className={css.row}>
          <Link to={comicPath(s)} className={css.main} aria-label={`Open ${s.title}`}>
            <Cover item={s} w={w} />
            <span className={ui.grow}>
              <span className={css.name}>{s.title}</span>
              <span className={css.sub}>{line(s)}</span>
            </span>
          </Link>
          {canRead(s) && (
            <Btn line size="mid" className={css.quick} aria-label={`${nextName(s)} of ${s.title} read`} onClick={() => void c.read(s)}>
              +1
            </Btn>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Between "On the go" and "Up next", once he follows one. */
export function ComicsCard({ c, wide, yesterday }: { c: Comics; wide?: boolean; yesterday?: boolean }) {
  const n = c.following.length;
  return (
    <Card label="New chapters" className={wide ? undefined : css.going}>
      <div className={cx(css.head, !wide && css.headPhone)}>
        <Link to="/shelf/all?kind=comics" className={css.headLink}>
          <Heading>New chapters</Heading>
        </Link>
        <TextLink className={css.add} to="/shelf/add" label="Add one">
          Add
        </TextLink>
      </div>
      {n ? <ComicRows list={c.following.slice(0, ROWS)} c={c} w={54} /> : <p className={css.none}>None that you follow now.</p>}
      {(n > ROWS || !n) && (
        <TextLink className={css.rest} to="/shelf/all?kind=comics">
          {n ? `All ${n}` : 'See them all'}
        </TextLink>
      )}
      {yesterday && <ForYesterday className={css.yesterday} />}
    </Card>
  );
}
