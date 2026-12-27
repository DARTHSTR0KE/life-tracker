// Everything on the shelf: what waits, what is finished, and a search once there are many.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Chips, GoRow } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { count } from '../../rules/words';
import { Cover } from './Cover';
import { itemLine, itemPath, nextLine, useShelf, type Item } from './useShelf';
import css from './shelf.module.css';

type Which = 'all' | 'books' | 'games';
const MANY = 8;

export function AllShelf() {
  const s = useShelf();
  const [params, setParams] = useSearchParams();
  const asked = params.get('kind');
  const which: Which = asked === 'books' || asked === 'games' ? asked : 'all';
  const [q, setQ] = useState('');
  const text = q.trim().toLowerCase();
  const fits = (x: Item) => (which === 'all' || which === `${x.kind}s`) && (!text || `${x.it.title} ${x.kind === 'book' ? (x.it.author ?? '') : ''}`.toLowerCase().includes(text));
  const done = [...s.booksDone.map((it): Item => ({ kind: 'book', it })), ...s.gamesDone.map((it): Item => ({ kind: 'game', it }))].sort((a, b) => (b.it.finished_at ?? '').localeCompare(a.it.finished_at ?? ''));
  const all = s.onTheGo.length + s.next.length + done.length;
  const [going, next, over] = [s.onTheGo.filter(fits), s.next.filter(fits), done.filter(fits)];
  const [b, g] = [s.booksThisYear.length, s.gamesThisYear.length];
  const year = [b && (s.settings.yearBookGoal ? `${b} of ${s.settings.yearBookGoal} books` : count(b, 'book')), g && count(g, 'game')].filter(Boolean).join(' and ');
  return (
    <ListPage title="On the shelf" sub={year ? `${year} finished this year` : `${s.next.length} waiting`} back="/shelf" picture="read" blur>
      <Card label="Find">
        <div className={css.filter}>
          <Chips<Which>
            label="Show"
            value={which}
            options={[
              { value: 'all', label: 'All' },
              { value: 'books', label: 'Books' },
              { value: 'games', label: 'Games' },
            ]}
            onChange={(w) => setParams(w === 'all' ? {} : { kind: w }, { replace: true })}
          />
          {all > MANY && <input className={ui.input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find one" aria-label="Find a book or a game" />}
          <GoRow plain icon="plus" title="Add a game or a book" to="/shelf/add" />
        </div>
      </Card>
      {text && !going.length && !next.length && !over.length && <p className={css.quiet}>Nothing with that name.</p>}
      <List title="On the go" items={going} line={itemLine} />
      <List title="Up next" items={next} line={nextLine} />
      <List title="Finished" items={over} line={(x) => (x.kind === 'book' ? (x.it.author ?? 'Book') : nextLine(x))} />
    </ListPage>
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
