import { Card, ListPage } from '../../components/Page';
import { Row } from '../../components/rows';
import { useSecretDays } from '../../data/hooks';
import { SECRETS, secretsFound } from '../../rules/secrets';
import { vocabulary } from '../../theme/vocabulary';
import css from './me.module.css';

const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long' });

/** Little secrets: the ones he found, and a nudge for the others. They give no points. */
export function SecretsScreen() {
  const found = useSecretDays();
  const mine = SECRETS.filter((s) => found.has(s.code)).sort((a, b) => found.get(b.code)!.localeCompare(found.get(a.code)!));
  return (
    <ListPage title="Little secrets" sub={`${secretsFound(found.keys())} of ${SECRETS.length} found`} back="/me" picture="walk">
      <Card label="Little secrets">
        {mine.map((s) => (
          <Row key={s.code} className={css.secret} icon="eye" title={s.name} small={`Found on ${dateFmt.format(new Date(found.get(s.code)!))}. ${s.found}`} />
        ))}
        {SECRETS.filter((s) => !found.has(s.code)).map((s) => (
          <Row key={s.code} className={`${css.secret} ${css.hidden}`} icon="eye_off" title="Not found yet" small={`${vocabulary[s.theme].themeName}: ${s.hint[0].toLowerCase()}${s.hint.slice(1)}`} />
        ))}
      </Card>
    </ListPage>
  );
}
