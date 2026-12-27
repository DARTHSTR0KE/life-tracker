// The pop-up made small: a round picture of what he is doing with the time that has passed as a ring
// round it, what is on, its one button. Light paper by day, dark at night. After an hour in one go it
// says something above it.
import { Icon, type IconName } from '../../components/Icon';
import { Fit } from '../../components/Fit';
import { Btn, cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { startPanelDrag } from '../../platform/desktop';
import type { Picture } from '../../rules/scene';
import type { Light } from '../../rules/sun';
import { roundArt } from '../../scenes/pictures';
import { useThemeStore } from '../../theme/themeStore';
import s from './panel.module.css';

export interface StripProps {
  sub: string;
  title: string;
  /** How far along, 0 to 1; null: the ring stays empty. */
  f: number | null;
  act: { label: string; icon: IconName; run: () => void; /** With only a line round it. */ quiet?: boolean } | null;
  onOpen: () => void;
  talk: { text: string; yes: { label: string; run: () => void }; no: { label: string; run: () => void } } | null;
  /** There was no room above it: then he says it below. */
  below: boolean;
  /** What he is doing now, small and round. */
  picture: Picture;
  light: Light;
}
export function Strip({ sub, title, f, act, onOpen, talk, below, picture, light }: StripProps) {
  const theme = useThemeStore((x) => x.theme);
  const says = talk && (
    <section className={cx(s.talk, below && s.talkBelow)} data-preview={theme} data-light="day" role="status">
      <p>{talk.text}</p>
      <div className={s.buttons}>
        <Btn size="mid" onClick={talk.yes.run}>
          {talk.yes.label}
        </Btn>
        <Btn size="mid" line onClick={talk.no.run}>
          {talk.no.label}
        </Btn>
      </div>
      <i className={s.point} aria-hidden />
    </section>
  );
  return (
    <div className={s.small}>
      {!below && says}
      <div className={s.strip} data-strip data-preview={theme} data-light={light} onPointerDown={startPanelDrag}>
        <button type="button" className={s.stripOpen} data-drag onClick={onOpen} aria-label={`${title}. ${sub}. Open the pop-up`}>
          <span className={s.stripSub}>
            <Fit>{sub}</Fit>
          </span>
          <span className={s.stripTitle}>
            <Fit least={0.88}>{title}</Fit>
          </span>
        </button>
        {act && (
          <button type="button" className={cx(ui.btn, act.quiet ? ui.line : ui.primary, s.stripAct)} onClick={act.run} aria-label={act.label}>
            <Icon name={act.icon} size={22} />
          </button>
        )}
        <span className={s.seen} aria-hidden>
          <img src={roundArt(picture, theme, light)} alt="" />
          <svg viewBox="0 0 66 66">
            <circle cx="33" cy="33" r="31" fill="none" stroke="var(--ln)" strokeWidth="3" />
            {f !== null && <circle cx="33" cy="33" r="31" fill="none" stroke="var(--acc)" strokeWidth="3.6" strokeLinecap="round" pathLength={1} strokeDasharray={`${f} 1`} />}
          </svg>
        </span>
      </div>
      {below && says}
    </div>
  );
}
