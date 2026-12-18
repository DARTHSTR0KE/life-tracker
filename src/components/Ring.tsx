import type { ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import styles from './Ring.module.css';

export type RingState = 'progress' | 'tap' | 'done';

interface Props {
  /** 0..1 for 'progress'. */
  value?: number;
  state: RingState;
  size?: number;
  /** Icon or short text inside a progress ring. */
  children?: ReactNode;
}

/** App-icon style progress ring (Phone in hand). Done = solid circle with a tick; tap = dashed with a plus. */
export function Ring({ value = 0, state, size = 66, children }: Props) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <span className={styles.ring} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden focusable="false">
        {state === 'done' ? (
          <circle className={styles.doneFill} cx={size / 2} cy={size / 2} r={size / 2 - 2} />
        ) : state === 'tap' ? (
          <circle className={styles.dashed} cx={size / 2} cy={size / 2} r={r} />
        ) : (
          <>
            <circle className={styles.track} cx={size / 2} cy={size / 2} r={r} />
            {pct > 0 && (
              <circle
                className={styles.bar}
                cx={size / 2}
                cy={size / 2}
                r={r}
                strokeDasharray={`${pct * c} ${c}`}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            )}
          </>
        )}
      </svg>
      <span className={state === 'done' ? `${styles.inner} ${styles.innerDone}` : state === 'tap' ? `${styles.inner} ${styles.innerTap}` : styles.inner}>
        {state === 'done' ? <Check size={size * 0.42} strokeWidth={3} /> : state === 'tap' ? <Plus size={size * 0.34} strokeWidth={2.4} /> : children}
      </span>
    </span>
  );
}
