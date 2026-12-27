import { Card, ListPage } from '../../components/Page';
import { Row } from '../../components/rows';
import { useSecretDays } from '../../data/hooks';
import { useHidden } from '../../data/onlyMine';
import { secretsFound, secretsShown } from '../../rules/secrets';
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
