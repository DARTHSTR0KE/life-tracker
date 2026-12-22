import { Link } from 'react-router-dom';
import { Bar, cx, Heading, SectionHead, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { MeLinks, SecretRow, Stats, Treats, Week } from '../me/MeParts';
import type { Me } from '../me/useMe';
import type { World } from '../useWorld';
import { WorldScene } from '../WorldScene';
import css from './wideMe.module.css';

/** Ro at home on the laptop: the numbers in front of the room, then the week, treats and secrets. */
export function WideMe({ me, world }: { me: Me; world: World }) {
  return (
    <div className={css.page}>
      <header className={css.hero}>
        <WorldScene world={world} activity={world.activity === 'read' ? 'read' : world.activity === 'sleep' ? 'sleep' : 'game'} right noWindow />
        <div className={css.fade} />
        <Heading as="h1" className={css.title}>
          Your place
        </Heading>
        <div className={css.stats}>
          <Stats me={me} />
          <div className={css.level}>
            <Bar value={me.levelPart} label={`Level ${me.level}`} />
          </div>
        </div>
      </header>
      <div className={css.cols}>
        <section>
          <SectionHead title="This week" note={me.best > me.streak ? `Best run ${me.best} days` : 'Your best run yet'} />
          <Week me={me} />
          <p className={css.freeze}>{me.freezes ? `${me.freezes} streak ${me.freezes === 1 ? 'freeze' : 'freezes'} ready, for a day that gets away.` : 'Three of the four everyday things keep the streak.'}</p>
          <MeLinks me={me} />
        </section>
        <section>
          <SectionHead title="Treats" action={<TextLink to="/me/treats">All treats</TextLink>} />
          <div className={css.treats}>
            <Treats me={me} n={6} />
          </div>
        </section>
        <section>
          <SectionHead title="Little secrets" note={`${me.secret.total} found`} />
          <div className={css.secret}>
            <SecretRow me={me} />
          </div>
          {me.secret.hint && me.secret.last && (
            <Link to="/me/secrets" className={cx(ui.small, css.hint)}>
              <span className={ui.faint}>A hint</span>
              {me.secret.hint.hint}
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
