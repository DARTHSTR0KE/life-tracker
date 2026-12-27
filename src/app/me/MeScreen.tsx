import { Heading } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { GoRow } from '../../components/rows';
import { count } from '../../rules/words';
import { useWide } from '../../theme/useWide';
import { useMe } from './useMe';
import css from './me.module.css';

/** You: his points, and the way to treats, badges, the week, the secrets and the settings. */
export function MeScreen() {
  const me = useMe();
  const wide = useWide();
  const can = me.treats.filter((t) => t.cost <= me.pts).length;
  return (
    <ListPage title="You" sub={me.streak ? `${count(me.streak, 'day', 'days', true)} in a row` : 'A new row starts today'} back="/" picture="coffee" cols="5fr 7fr">
      <Card label="Your points" className={css.points}>
        <Heading as="p" size="hero" className={css.big}>
          {me.pts.toLocaleString('en-IN')}
        </Heading>
        <p>
          points to spend
          <span>{count(me.goodDays, 'good day')} this month</span>
          {wide && <span>Level {me.level}</span>}
        </p>
      </Card>
      <Card label="More about you" className={css.more}>
        <GoRow icon="gift" title="Treats" note={can ? `${can} you can get` : undefined} to="/me/treats" />
        <GoRow icon="medal" title="Badges" note={`${me.badges.have} of ${me.badges.all}`} to="/me/badges" />
        <GoRow icon="chart" title="Your week" to="/me/time" />
        <GoRow icon="star" title="Your year" to="/me/year" />
        <GoRow icon="stack" title="Why things slip" to="/me/why" />
        <GoRow icon="search" title="Little secrets" note={`${me.secrets.have} of ${me.secrets.all}`} to="/me/secrets" />
        <GoRow icon="gear" title="Settings" to="/me/settings" />
      </Card>
    </ListPage>
  );
}
