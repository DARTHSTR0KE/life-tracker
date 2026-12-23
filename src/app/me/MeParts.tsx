import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { cx, Heading } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { SecretPic } from './SecretPic';
import type { Me } from './useMe';
import css from './me.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');

export function Stats({ me }: { me: Me }) {
  const st = (to: string, big: string, small: string) => (
    <Link to={to} className={css.stat}>
      <Heading as="span" className={css.statNo}>
        {big}
      </Heading>
      <span>{small}</span>
    </Link>
  );
  return (
    <div className={css.stats}>
      {st('/me/treats', nf(me.pts), 'points to spend')}
      {st('/me/badges', String(me.streak), 'day streak')}
      {st('/me/badges', `Lv ${me.level}`, `${nf(me.toNext)} to level ${me.level + 1}`)}
    </div>
  );
}

const MARK_WORDS = { done: 'done', freeze: 'covered by a freeze', none: 'a day off', today: 'today', next: 'tomorrow' } as const;
/** The last five days, today and tomorrow. A day off is just a plain mark. */
export function Week({ me }: { me: Me }) {
  return (
    <ul className={css.week} aria-label="This week">
      {me.week.map((d) => (
        <li key={d.day} aria-label={`${d.label}: ${MARK_WORDS[d.mark]}`}>
          <span className={cx(css.mark, css[d.mark])}>{(d.mark === 'done' || d.mark === 'freeze') && <Icon name={d.mark === 'done' ? 'tick' : 'star'} size={18} weight={d.mark === 'done' ? 3.2 : 2.2} />}</span>
          {d.label}
        </li>
      ))}
    </ul>
  );
}

const treatIcon = (name: string): IconName => (/movie|film|cinema|series|episode/i.test(name) ? 'film' : /game|gaming|console/i.test(name) ? 'pad' : /book/i.test(name) ? 'shelf' : 'gift');
export function Treats({ me, n = 3 }: { me: Me; n?: number }) {
  return (
    <div className={css.treats}>
      {me.treats.slice(0, n).map((r) => (
        <Link key={r.id} to="/me/treats" className={cx(ui.small, css.treat)}>
          <Icon name={treatIcon(r.name)} size={26} />
          <span className={css.treatName}>{r.name}</span>
          <span className={cx(css.cost, r.cost <= me.pts && css.can)}>{nf(r.cost)}</span>
        </Link>
      ))}
      {me.treats.length === 0 && (
        <Link to="/me/treats" className={cx(ui.small, css.treat)}>
          <Icon name="plus" size={26} />
          <span className={css.treatName}>Add a treat</span>
        </Link>
      )}
    </div>
  );
}

export function SecretRow({ me }: { me: Me }) {
  const { last, hint, here, of } = me.secret;
  return (
    <Link to="/me/secrets" className={cx(ui.big, css.secret)}>
      <SecretPic code={last?.code ?? hint?.code ?? ''} found={!!last} />
      <span className={ui.grow}>
        <span className={css.secretName}>{last ? last.done : 'Little secrets'}</span>
        <span className={ui.faint}>{last ? `${here} of ${of} secrets here` : hint?.hint}</span>
      </span>
      <Icon name="chev" size={20} />
    </Link>
  );
}

export function MeLinks({ me }: { me: Me }) {
  const row = (to: string, icon: IconName, label: string, note?: string) => (
    <Link to={to} className={css.link}>
      <Icon name={icon} size={20} />
      <span className={ui.grow}>{label}</span>
      {note && <span className={ui.faint}>{note}</span>}
      <Icon name="chev" size={18} />
    </Link>
  );
  return (
    <nav className={css.links} aria-label="More">
      {row('/me/badges', 'star', 'Badges', `${me.badges.have} of ${me.badges.all}`)}
      {row('/me/time', 'clock', 'Where the time went')}
    </nav>
  );
}
