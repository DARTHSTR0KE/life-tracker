import { Link } from 'react-router-dom';
import { cx, Heading, SectionHead, TextLink } from '../components/kit';
import ui from '../components/ui.module.css';
import { useWide } from '../theme/useWide';
import { MeLinks, SecretRow, Stats, Treats, Week } from './me/MeParts';
import { useMe } from './me/useMe';
import { useWorld } from './useWorld';
import { WideMe } from './wide/WideMe';
import { WorldScene } from './WorldScene';
import css from './me/me.module.css';

/** Ro at home: points, streak, level, the week, treats and secrets. */
export function MeScreen() {
  const wide = useWide();
  const me = useMe();
  const world = useWorld();
  if (wide) return <WideMe me={me} world={world} />;
  return (
    <>
      <header className={css.scene}>
        <WorldScene world={world} activity={world.activity === 'read' ? 'read' : world.activity === 'sleep' ? 'sleep' : 'game'} left={0} />
        <div className={css.fade} />
        <div className={ui.scrim} />
        <Heading as="h1" size="screen" className={cx(css.title, ui.shade)}>
          Your place
        </Heading>
        <Link to="/me/settings" className={css.settings}>
          <span className={ui.small}>Settings</span>
        </Link>
      </header>
      <div className={css.page}>
        <Stats me={me} />
        <Week me={me} />
        <section className={css.section}>
          <SectionHead title="Treats" action={<TextLink to="/me/treats">All treats</TextLink>} />
          <Treats me={me} />
        </section>
        <div className={css.section}>
          <SecretRow me={me} />
        </div>
        <MeLinks me={me} />
      </div>
    </>
  );
}
