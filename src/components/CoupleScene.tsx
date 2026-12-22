import type { CSSProperties, ReactNode } from 'react';
import { CAST } from '../characters/cast';
import type { ThemeId } from '../theme/vocabulary';
import { Character } from './Character';
import s from './CoupleScene.module.css';

/** The scenes the couple plays (docs/FEATURE-CHARACTERS-V2.md "The couple"). */
export type CoupleScene =
  | 'date' // date-day home: she leans on his shoulder, hearts rise
  | 'movie' // movie-night home: two call tiles lit by the screen, popcorn
  | 'evening' // together, a heart above
  | 'highfive'
  | 'selfie'
  | 'dance'
  | 'flower'
  | 'peekaboo'
  | 'twirl';

const HEART = 'M12 21s-7-4.4-9.5-9C.8 8.6 2.6 4 6.6 4c2.3 0 3.8 1.3 5.4 3.2C13.6 5.3 15.1 4 17.4 4c4 0 5.8 4.6 4.1 8-2.5 4.6-9.5 9-9.5 9z';

function Heart({ className, style, size = 22 }: { className?: string; style?: CSSProperties; size?: number }) {
  return (
    <span className={`${s.fx} ${s.heart} ${className ?? ''}`} style={style} aria-hidden>
      <svg width={size} height={size * 0.9} viewBox="0 0 24 22">
        <path d={HEART} fill="currentColor" />
      </svg>
    </span>
  );
}

function Hearts() {
  return (
    <>
      <Heart className={s.ht} style={{ left: '32%', top: 70 }} />
      <Heart className={`${s.ht} ${s.ht2}`} style={{ left: '45%', top: 40 }} />
      <Heart className={`${s.ht} ${s.ht3}`} style={{ left: '58%', top: 90 }} />
      <Heart className={`${s.ht} ${s.ht4}`} style={{ left: '40%', top: 120 }} />
    </>
  );
}

const Wrap = ({ className, children }: { className?: string; children: ReactNode }) => <div className={className}>{children}</div>;

/**
 * The companion and the partner of the theme together. `label` is read out; the drawing
 * itself is decorative. Reduce motion shows the still picture (no hearts, flashes or chases).
 */
export function CoupleScene({ theme, scene, size = 210, label, partnerName, height }: { theme: ThemeId; scene: CoupleScene; size?: number; label: string; partnerName?: string; height?: number }) {
  const { companion, partner } = CAST[theme];
  const style = { minHeight: height ?? size + 60 };

  if (scene === 'movie') {
    return (
      <div className={`${s.stage} ${s.room}`} style={style} role="img" aria-label={label}>
        <div className={s.tiles}>
          <div className={s.tile}>
            <span className={s.glow} aria-hidden />
            <Character id={companion} pose="hold" prop="popcorn" size={size * 0.8} />
            <span className={s.tileName}>You</span>
          </div>
          <div className={s.tile}>
            <span className={s.glow} style={{ animationDelay: '-1.3s' }} aria-hidden />
            <Character id={partner} pose="hold" prop="popcorn" size={size * 0.8} mirror />
            {partnerName && <span className={s.tileName}>{partnerName}</span>}
          </div>
        </div>
      </div>
    );
  }

  let left: ReactNode = <Character id={companion} size={size} />;
  let right: ReactNode = <Character id={partner} size={size} mirror />;
  let fx: ReactNode = null;
  let apart = false;
  switch (scene) {
    case 'date':
      left = <Wrap className={s.leanm}>{left}</Wrap>;
      right = <Wrap className={s.lean}>{right}</Wrap>;
      fx = <Hearts />;
      break;
    case 'evening':
      fx = <Heart style={{ left: '50%', top: 18, marginLeft: -14 }} size={28} />;
      break;
    case 'highfive':
      left = <Wrap className={s.hopA}><Character id={companion} pose="cheer" size={size} /></Wrap>;
      right = <Wrap className={s.hopB}><Character id={partner} pose="cheer" size={size} mirror /></Wrap>;
      fx = (
        <span className={`${s.fx} ${s.spark}`} style={{ left: '50%', top: 24, marginLeft: -12, fontSize: 26 }} aria-hidden>
          ✦
        </span>
      );
      break;
    case 'selfie':
      left = <Character id={companion} pose="hold" prop="phone" size={size} />;
      fx = <span className={`${s.fx} ${s.flash}`} aria-hidden />;
      break;
    case 'dance':
      left = <Wrap className={s.swayA}>{left}</Wrap>;
      right = <Wrap className={s.swayB}>{right}</Wrap>;
      fx = (
        <>
          <span className={`${s.fx} ${s.note}`} style={{ left: '30%', top: 40 }} aria-hidden>
            ♪
          </span>
          <span className={`${s.fx} ${s.note} ${s.note2}`} style={{ left: '62%', top: 60 }} aria-hidden>
            ♫
          </span>
        </>
      );
      break;
    case 'flower':
      left = <Character id={companion} pose="hold" prop="flower" size={size} />;
      fx = <Hearts />;
      break;
    case 'peekaboo':
      apart = true;
      right = <Wrap className={s.peek}><Character id={partner} pose="wave" size={size} mirror /></Wrap>;
      break;
    case 'twirl':
      right = <Wrap className={s.twirl}>{right}</Wrap>;
      fx = <Heart style={{ left: '60%', top: 30 }} />;
      break;
  }

  return (
    <div className={s.stage} style={style} role="img" aria-label={label}>
      <span className={s.sun} aria-hidden />
      <span className={s.ground} aria-hidden />
      {fx}
      <div className={apart ? `${s.pair} ${s.apart}` : s.pair}>
        {left}
        {right}
      </div>
    </div>
  );
}
