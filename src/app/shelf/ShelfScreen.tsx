// [40] and, on the laptop, [82]: what is on the go, what is next, and one for tonight.
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Bar, Btn, cx, Heading, TextLink } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import ui from '../../components/ui.module.css';
import { useWide } from '../../theme/useWide';
import { ForYesterday } from '../ForYesterday';
import { ComicsCard } from './Comics';
import { Cover } from './Cover';
import { MoodForm } from './FindOne';
import { HowItWas } from './HowItWas';
import { itemLine, itemPath, itemProgress, readOut, useShelf, type Item, type Shelf } from './useShelf';
import { comicPath, useComics } from './useComics';
import css from './shelf.module.css';

export function ShelfScreen() {
  const wide = useWide();
  const s = useShelf();
  const c = useComics();
  const [params] = useSearchParams();
  // Links of older versions: one book or game, a tab, "Pick one".
  const linked = params.get('open');
  const item = linked ? s.find(linked) : undefined;
  if (linked && c.find(linked)) return <Navigate to={comicPath({ id: linked })} replace />;
  if (item) return <Navigate to={itemPath(item)} replace />;
  if (params.has('pick')) return <Navigate to="/shelf/find" replace />;
  const tab = params.get('tab');
  if (tab === 'books' || tab === 'games') return <Navigate to={params.has('add') ? '/shelf/add' : `/shelf/all?kind=${tab}`} replace />;

  // Without one, Shelf is as it was.
  const comics = c.all.length > 0;
  const n = s.onTheGo.length;
  const waiting = s.next.length;
  const sub = [n ? `${n} on the go` : 'Nothing on the go', wide && waiting ? `${waiting} waiting` : ''].filter(Boolean).join(', ');
  if (wide)
    return (
      <ListPage title="Shelf" sub={sub} picture="read" cols={comics ? '398fr 378fr 192fr 304fr' : '660fr 318fr 318fr'}>
        <Card title="On the go" note={n ? <span className={css.count}>{n}</span> : undefined}>
          <OnTheGo s={s} w={comics ? 66 : 82} />
        </Card>
        {comics && <ComicsCard c={c} wide />}
        <Card label="Up next">
          <div className={css.head}>
            <Link to="/shelf/all" className={css.headLink}>
              <Heading>Up next</Heading>
            </Link>
            <TextLink className={css.add} to="/shelf/add">
              Add
            </TextLink>
          </div>
          {waiting ? <Covers items={s.next.slice(0, comics ? 1 : 2)} w={112} /> : <p className={css.none}>Nothing waiting. Add one for later.</p>}
          {waiting > (comics ? 1 : 2) && (
            <TextLink className={css.rest} to="/shelf/all">
              {comics ? `All ${waiting}` : `All ${waiting} on the shelf`}
            </TextLink>
          )}
          {waiting <= (comics ? 1 : 2) && s.booksDone.length + s.gamesDone.length > 0 && (
            <TextLink className={css.rest} to="/shelf/all">
              What you finished
            </TextLink>
          )}
        </Card>
        <Card title="For tonight">
          <MoodForm wide />
        </Card>
        <HowItWas />
      </ListPage>
    );
  return (
    <ListPage title="Shelf" sub={sub} points picture="read">
      <Card label="On the go" className={css.going}>
        <OnTheGo s={s} w={66} />
        {s.reading.length > 0 && <ForYesterday className={css.yesterday} />}
      </Card>
      {comics && <ComicsCard c={c} yesterday={!s.reading.length} />}
      <Card label="Up next">
        <Link to="/shelf/all" className={css.next}>
          <span className={ui.grow}>
            <span className={css.nextName}>Up next</span>
            <span className={css.sub}>{waiting ? `${waiting} on the shelf` : 'Nothing waiting yet'}</span>
          </span>
          {s.next.slice(0, 2).map((x) => (
            <Cover key={x.it.id} item={x.it} w={54} />
          ))}
          {!waiting && <Icon name="chev" size={17} />}
        </Link>
        <div className={css.under}>
          {n + waiting + c.fresh > 0 && (
            <TextLink icon="dice" to="/shelf/find">
              Find me one for tonight
            </TextLink>
          )}
          <TextLink icon={n + waiting ? undefined : 'plus'} to="/shelf/add" label="Add a game or a book">
            {n + waiting ? 'Add' : 'Add a game or a book'}
          </TextLink>
        </div>
      </Card>
      <HowItWas />
    </ListPage>
  );
}

function OnTheGo({ s, w }: { s: Shelf; w: number }) {
  if (!s.onTheGo.length)
    return (
      <div className={css.empty}>
        <p className={css.none}>{s.next.length ? 'Pick one from Up next, or let me find you one.' : 'Add the book you are reading or the game you are playing.'}</p>
        <Btn line to={s.next.length ? '/shelf/all' : '/shelf/add'}>
          {s.next.length ? 'See the shelf' : 'Add one'}
        </Btn>
      </div>
    );
  const many = s.onTheGo.length > 2;
  return (
    <ul className={cx(css.rows, w > 70 && css.wideRows, many && css.many)}>
      {s.onTheGo.map((x) => (
        <GoingRow key={x.it.id} x={x} s={s} w={many ? 54 : w} />
      ))}
    </ul>
  );
}

function GoingRow({ x, s, w }: { x: Item; s: Shelf; w: number }) {
  const navigate = useNavigate();
  const f = itemProgress(x);
  const playing = s.running?.game_id === x.it.id;
  return (
    <li className={css.row}>
      <Link to={itemPath(x)} className={css.main} aria-label={`Open ${x.it.title}`}>
        <Cover item={x.it} w={w} />
        <span className={ui.grow}>
          <span className={css.name}>{x.it.title}</span>
          <span className={css.sub}>{playing ? 'Playing now' : itemLine(x)}</span>
          {f !== undefined && <Bar value={f} />}
        </span>
      </Link>
      {x.kind === 'game' ? (
        <Btn line size="mid" className={css.quick} aria-label={playing ? `${x.it.title}: playing now` : `Play ${x.it.title}`} onClick={() => navigate(itemPath(x))}>
          {playing ? 'Stop' : 'Play'}
        </Btn>
      ) : readOut(x) ? (
        <Btn line size="mid" className={css.quick} onClick={() => void s.finish(x)}>
          Finish
        </Btn>
      ) : (
        <Btn line size="mid" className={css.quick} aria-label={`5 more pages of ${x.it.title}`} onClick={() => void s.addPages(x.it, 5)}>
          +5
        </Btn>
      )}
    </li>
  );
}

export function Covers({ items, w }: { items: Item[]; w: number }) {
  return (
    <ul className={css.covers}>
      {items.map((x) => (
        <li key={x.it.id}>
          <Link to={itemPath(x)} aria-label={x.it.title}>
            <Cover item={x.it} w={w} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
