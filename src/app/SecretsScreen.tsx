import { cx, Heading } from '../components/kit';
import { ScreenHeader } from '../components/ScreenHeader';
import ui from '../components/ui.module.css';
import { useSecrets } from '../data/hooks';
import { SECRETS, secretsFound } from '../rules/secrets';
import { THEMES, vocabulary } from '../theme/vocabulary';
import { SecretPic } from './me/SecretPic';
import css from './me/me.module.css';

/** Little secrets: the ones found, and a nudge for the rest. */
export function SecretsScreen() {
  const found = useSecrets();
  return (
    <>
      <ScreenHeader title="Little secrets" backTo="/me" meta={`${secretsFound(found)} of ${SECRETS.length}`} />
      <div className={css.page}>
        <p className={ui.muted}>Small things hiding in the pictures. Tap one when you see it. They give no points.</p>
        {THEMES.map((t) => (
          <section key={t} className={css.section}>
            <Heading>{vocabulary[t].themeName}</Heading>
            <ul className={css.secrets}>
              {SECRETS.filter((s) => s.theme === t).map((s) => (
                <li key={s.code} className={ui.small}>
                  <SecretPic code={s.code} found={found.has(s.code)} />
                  <span className={ui.grow}>
                    <span className={cx(css.secretName)}>{found.has(s.code) ? s.name : 'Not found yet'}</span>
                    <span className={ui.faint}>{found.has(s.code) ? s.found : s.hint}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
