// The pop-up made small, [86]: Ro's head, what is on, its one button. It is dark by day too, so that it
// is found again between the windows. After an hour in one go Ro says something above it.
import { Icon, type IconName } from '../../components/Icon';
import { Btn, cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { startPanelDrag } from '../../platform/desktop';
import { worldArt } from '../../scenes/pictures';
import { useThemeStore } from '../../theme/themeStore';
import s from './panel.module.css';

export interface StripProps {
  sub: string;
  title: string;
  /** How far along, 0 to 1; null: no line. */
  f: number | null;
  act: { label: string; icon: IconName; run: () => void } | null;
  onOpen: () => void;
  talk: { text: string; yes: { label: string; run: () => void }; no: { label: string; run: () => void } } | null;
  /** There was no room above it: then he says it below. */
  below: boolean;
}
export function Strip({ sub, title, f, act, onOpen, talk, below }: StripProps) {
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
      <div className={s.strip} data-preview={theme} data-light="night" onPointerDown={startPanelDrag}>
        <button type="button" className={s.stripOpen} data-drag onClick={onOpen} aria-label={`${title}. ${sub}. Open the pop-up`}>
          <span className={s.stripSub}>{sub}</span>
          <span className={cx(s.stripTitle, ui.cut)}>{title}</span>
          {f !== null && (
            <span className={s.stripLine} aria-hidden>
              <i style={{ transform: `scaleX(${f})` }} />
            </span>
          )}
        </button>
        {act && (
          <button type="button" className={cx(ui.btn, ui.primary, s.stripAct)} onClick={act.run} aria-label={act.label}>
            <Icon name={act.icon} size={22} />
          </button>
        )}
        <img src={worldArt('head', theme, '-ro')} alt="" className={s.head} />
      </div>
      {below && says}
    </div>
  );
}
