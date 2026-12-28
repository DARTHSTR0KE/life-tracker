// "Your day" on the phone (/day): the day above, below it what has no time yet. On the laptop that is Today.
import { Navigate } from 'react-router-dom';
import { PageHead } from '../../components/PageHead';
import { useWide } from '../../theme/useWide';
import { usePicture } from '../../scenes/backdrop';
import { useTodaySheets, useUnderDate } from '../TodayScreen';
import { useDay } from '../useDay';
import { usePictureNow } from '../usePictureNow';
import { Planner } from './Planner';
import css from './planner.module.css';

export function DayScreen() {
  const wide = useWide();
  const d = useDay();
  const sheets = useTodaySheets();
  const under = useUnderDate(d);
  usePicture(usePictureNow(d), { blur: true });
  if (wide) return <Navigate to="/" replace />;
  return (
    <div className={css.phone}>
      <PageHead title="Your day" sub={under} back="/" />
      <Planner d={d} sheets={sheets} />
      {sheets.view}
    </div>
  );
}
