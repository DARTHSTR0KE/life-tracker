import { cx } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Row } from '../../components/rows';
import { useSecretDays } from '../../data/hooks';
import { useHidden } from '../../data/onlyMine';
import { FINDS, secretsFound, secretsShown } from '../../rules/secrets';
import { art } from '../../scenes/pictures';
import { vocabulary } from '../../theme/vocabulary';
import css from './me.module.css';

const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long' });

/** Little secrets: the ones he found, and a nudge for the others. They give no points. */
export function SecretsScreen() {
  const found = useSecretDays();
  const secrets = secretsShown(useHidden());
  const mine = secrets.filter((s) => found.has(s.code)).sort((a, b) => found.get(b.code)!.localeCompare(found.get(a.code)!));
  return (
    <ListPage title="Little secrets" sub={`${secretsFound(found.keys(), secrets)} of ${secrets.length} found`} back="/me" picture="walk">
      <Card title="One find a month" note={`${FINDS.filter((f) => found.has(f.code)).length} of 12`}>
        <ul className={css.finds}>
          {FINDS.map((f) => (
            <li key={f.code} className={cx(!found.has(f.code) && css.hidden)}>
              {found.has(f.code) ? <img src={art(`ui/secret-${f.code}.webp`)} alt={f.name} /> : <b aria-label="Not found yet">?</b>}
              <span>{f.month.slice(0, 3)}</span>
            </li>
          ))}
        </ul>
        <p className={css.findsNote}>Each stands somewhere in the pictures for its month. One you missed comes back next year.</p>
      </Card>
      <Card label="Little secrets">
        {mine.map((s) => (
          <Row key={s.code} className={css.secret} icon="eye" title={s.name} small={`Found on ${dateFmt.format(new Date(found.get(s.code)!))}. ${s.found}`} />
        ))}
        {secrets.filter((s) => !found.has(s.code)).map((s) => (
          <Row key={s.code} className={`${css.secret} ${css.hidden}`} icon="eye_off" title="Not found yet" small={`${vocabulary[s.theme].themeName}: ${s.hint[0].toLowerCase()}${s.hint.slice(1)}`} />
        ))}
      </Card>
    </ListPage>
  );
}
