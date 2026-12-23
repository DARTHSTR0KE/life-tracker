import { Navigate, useNavigate } from 'react-router-dom';
import { cx, Heading, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { useWide } from '../../theme/useWide';
import { usePlanDay } from '../PlanDay';
import { useWorld } from '../useWorld';
import { WorldScene } from '../WorldScene';
import css from './widePlan.module.css';

/** Plan the day on the laptop. (The phone does it in a sheet over Today.) */
export function PlanScreen() {
  const wide = useWide();
  return wide ? <WidePlan /> : <Navigate to="/" state="plan" replace />;
}

const greeting = (min: number) => (min < 12 * 60 ? 'Morning, Rohit' : min < 17 * 60 ? 'Afternoon, Rohit' : 'Evening, Rohit');

function WidePlan() {
  const navigate = useNavigate();
  const world = useWorld();
  const p = usePlanDay(() => navigate('/'));
  return (
    <div className={css.page}>
      <div className={css.scene}>
        <WorldScene world={world} activity="walk" at={0.5} h={190} />
        <div className={css.fade} />
        <div className={css.hello}>
          <Heading className={ui.shade}>{greeting(p.d.clockMin)}</Heading>
          <p className={ui.shade}>Two minutes, then the day is set.</p>
        </div>
      </div>
      <div className={css.side}>
        <div className={css.top}>
          <span className={css.stepNo}>{p.label}</span>
          <TextLink quiet onClick={p.skip}>
            Skip today
          </TextLink>
        </div>
        <Heading as="h1" className={css.title}>
          {p.title}
        </Heading>
        <p className={css.sub}>{p.sub}</p>
        <div className={cx(css.body)}>{p.body}</div>
        <div className={css.foot}>{p.foot}</div>
      </div>
    </div>
  );
}
