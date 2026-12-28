// Everything on the shelf: what waits, what is finished, and a search once there are many.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Chips, GoRow } from '../../components/rows';
import ui from '../../components/ui.module.css';
import type { Series as SeriesRow } from '../../data/db';
import { kindName, nextName } from '../../rules/comics';
import { count } from '../../rules/words';
import { ComicRows } from './Comics';
import { Cover } from './Cover';
import { useComics, type Comics } from './useComics';
import { itemLine, itemPath, nextLine, useShelf, type Item } from './useShelf';
import css from './shelf.module.css';

type Which = 'all' | 'books' | 'games' | 'comics';
const MANY = 8;

export function AllShelf() {
  const s = useShelf();
  const c = useComics();
  const [params, setParams] = useSearchParams();
  const asked = params.get('kind');
  const which: Which = asked === 'books' || asked === 'games' || asked === 'comics' ? asked : 'all';
  const [q, setQ] = useState('');
  const text = q.trim().toLowerCase();
  const fits = (x: Item) => (which === 'all' || which === `${x.kind}s`) && (!text || `${x.it.title} ${x.kind === 'book' ? (x.it.author ?? '') : ''}`.toLowerCase().includes(text));
  const done = [...s.booksDone.map((it): Item => ({ kind: 'book', it })), ...s.gamesDone.map((it): Item => ({ kind: 'game', it }))].sort((a, b) => (b.it.finished_at ?? '').localeCompare(a.it.finished_at ?? ''));
  const all = s.onTheGo.length + s.next.length + done.length + c.all.length;
  const comics = (l: SeriesRow[]) => (which === 'all' || which === 'comics' ? l.filter((x) => !text || `${x.title} ${x.author ?? ''}`.toLowerCase().includes(text)) : []);
  const [following, aside, through] = [comics(c.following), comics(c.aside), comics(c.finished)];
  const [going, next, over] = [s.onTheGo.filter(fits), s.next.filter(fits), done.filter(fits)];
  const [b, g] = [s.booksThisYear.length, s.gamesThisYear.length];
  const year = [b && (s.settings.yearBookGoal ? `${b} of ${s.settings.yearBookGoal} books` : count(b, 'book')), g && count(g, 'game')].filter(Boolean).join(' and ');
  return (
    <ListPage title="On the shelf" sub={which === 'comics' ? (c.fresh ? `${c.fresh} with new chapters` : c.following.length ? 'All up to date' : 'Manga, manhwa and comics') : year ? `${year} finished this year` : `${s.next.length} waiting`} back="/shelf" picture="read" blur>
      <Card label="Find">
        <div className={cx(css.filter, c.all.length > 0 && css.four)}>
          <Chips<Which>
            label="Show"
            value={which}
            options={[
              { value: 'all', label: 'All' },
              { value: 'books', label: 'Books' },
              { value: 'games', label: 'Games' },
              ...(c.all.length || which === 'comics' ? [{ value: 'comics' as const, label: 'Comics' }] : []),
            ]}
            onChange={(w) => setParams(w === 'all' ? {} : { kind: w }, { replace: true })}
          />
          {all > MANY && <input className={ui.input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find one" aria-label="Find one on the shelf" />}
          <GoRow plain icon="plus" title="Add one" to="/shelf/add" />
        </div>
      </Card>
      {text && !going.length && !next.length && !over.length && !following.length && !aside.length && !through.length && <p className={css.quiet}>Nothing with that name.</p>}
      <List title="On the go" items={going} line={itemLine} />
      <Series title="Following" list={following} c={c} />
      <List title="Up next" items={next} line={nextLine} />
      <List title="Finished" items={over} line={(x) => (x.kind === 'book' ? (x.it.author ?? 'Book') : nextLine(x))} />
      <Series title="Put aside" list={aside} c={c} line={(x) => `${kindName(x.kind)}, ${nextName(x).toLowerCase()} is next`} />
      <Series title={which === 'comics' ? 'Finished' : 'Finished comics'} list={through} c={c} line={(x) => x.author ?? kindName(x.kind)} />
    </ListPage>
  );
}

function Series({ title, list, c, line }: { title: string; list: SeriesRow[]; c: Comics; line?: (s: SeriesRow) => string }) {
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  return (
    <Card title={title} note={list.length}>
      <ComicRows list={open ? list : list.slice(0, SOME)} c={c} w={42} line={line} />
      {list.length > SOME && <GoRow plain title={open ? 'Fewer' : `All ${list.length}`} onClick={() => setOpen(!open)} />}
    </Card>
  );
}

const SOME = 6;
function List({ title, items, line }: { title: string; items: Item[]; line: (x: Item) => string }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  return (
    <Card title={title} note={items.length}>
      <ul className={css.list}>
        {(open ? items : items.slice(0, SOME)).map((x) => (
          <li key={x.it.id} className={css.listed}>
            <Link to={itemPath(x)} className={cx(css.main, css.small)}>
              <Cover item={x.it} w={42} />
              <span className={ui.grow}>
                <span className={css.hitName}>{x.it.title}</span>
                <span className={css.sub}>{line(x)}</span>
              </span>
              <Icon name="chev" size={17} />
            </Link>
          </li>
        ))}
      </ul>
      {items.length > SOME && <GoRow plain title={open ? 'Fewer' : `All ${items.length}`} onClick={() => setOpen(!open)} />}
    </Card>
  );
}
