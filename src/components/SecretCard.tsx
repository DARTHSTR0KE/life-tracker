import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useFeedback } from '../app/feedback';
import { useSecrets } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { findOf, secretInfo, secretsFound, secretsShown } from '../rules/secrets';
import { art, worldArt } from '../scenes/pictures';
import { useThemeStore } from '../theme/themeStore';
import { TOAST_MS } from '../rules/moments';
import { Heading } from './kit';
import ui from './ui.module.css';
import css from './Overlays.module.css';

/** You found a little secret. */
export function SecretCard() {
  const theme = useThemeStore((s) => s.theme);
  const found = useSecrets();
  const secrets = secretsShown(useHidden());
  const secret = useFeedback((s) => s.secret);
  const dismiss = useFeedback((s) => s.dismissSecret);
  useEffect(() => {
    if (!secret) return;
    const t = setTimeout(dismiss, TOAST_MS + 2000);
    return () => clearTimeout(t);
  }, [secret, dismiss]);
  const find = secret && findOf(secret.code);
  const info = find ? { name: find.name, found: `${find.month}’s find.` } : secret && secretInfo(secret.code);
  if (!secret || !info) return null;
  return (
    <section className={css.toast} role="status" onClick={dismiss}>
      <img src={find ? art(`ui/secret-${find.code}.webp`) : worldArt('head', theme, '-ro')} alt="" />
      <span className={css.toastText}>
        <Heading as="p" className={css.toastTitle}>
          {info.name}
        </Heading>
        <span className={ui.faint}>
          {info.found}
          {secret.first && !find && ` ${secretsFound(found, secrets)} of ${secrets.length} found.`}
        </span>
      </span>
      {secret.first && (
        <Link to="/me/secrets" className={css.undo}>
          See all
        </Link>
      )}
    </section>
  );
}
