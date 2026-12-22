import { ScreenHeader } from '../../components/ScreenHeader';
import { MyDayPage } from './MyDayPage';
import css from './settings.module.css';

export function MyDayScreen() {
  return (
    <>
      <ScreenHeader title="My day" backTo="/me/settings" />
      <div className={css.page}>
        <MyDayPage />
      </div>
    </>
  );
}
