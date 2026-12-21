import { Award, Clock, Heart, Settings, ShoppingBag } from 'lucide-react';
import { List, ListRow, RowIcon } from '../components/ListRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { useBalances, useSettings } from '../data/hooks';
import { partnerName } from '../rules/partner';
import { money, useVocab } from '../theme/themeStore';
import s from './screens.module.css';

/** More (First Light, Skyline, Frontier): the screens that don't fit in four tabs. */
export function MoreScreen() {
  const v = useVocab();
  const { pts } = useBalances();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  return (
    <>
      <ScreenHeader title={v.titles.more} />
      <div className={s.section}>
        <List>
          <ListRow
            leading={
              <RowIcon tone="q1">
                <ShoppingBag size={20} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={v.titles.shop}
            value={money(v, pts)}
            to="/shop"
          />
          <ListRow
            leading={
              <RowIcon tone="warm">
                <Award size={20} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={v.titles.achievements}
            to="/achievements"
          />
          <ListRow
            leading={
              <RowIcon tone="cool">
                <Clock size={20} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={v.time.title}
            to="/time"
          />
          <ListRow
            leading={
              <RowIcon tone="q3">
                <Heart size={20} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={`${partner} notes`}
            to="/partner"
          />
          <ListRow
            leading={
              <RowIcon tone="q4">
                <Settings size={20} strokeWidth={2} aria-hidden />
              </RowIcon>
            }
            title={v.titles.settings}
            to="/settings"
          />
        </List>
      </div>
    </>
  );
}
