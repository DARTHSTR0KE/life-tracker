// "Your year": how far it is, "See an example" in each world, and every year there was, to open again.
import { useState } from 'react';
import { Btn } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Chips, GoRow } from '../../components/rows';
import { chapterCount, yearLine, yearName } from '../../content/year';
import { exampleYear } from '../../content/yearExample';
import { spelled } from '../../rules/words';
import { useNow, useTodayKey } from '../../data/hooks';
import { useHidden } from '../../data/onlyMine';
import { useYear } from '../../data/yearRepo';
import { RULES } from '../../rules/config';
import { cardsOf, daysIn, onlyMineYear, wrapYear } from '../../rules/year';
import { useThemeStore } from '../../theme/themeStore';
import type { ThemeId } from '../../theme/vocabulary';
import css from './year.module.css';

const WORLDS: { value: ThemeId; label: string }[] = [
  { value: 'vice', label: 'Vice Nights' },
  { value: 'skyline', label: 'Skyline' },
  { value: 'firstlight', label: 'First Light' },
];

export function YearPage() {
  const now = useNow(60_000).getTime();
  const today = useTodayKey();
  const own = useThemeStore((s) => s.theme);
  const [world, setWorld] = useState<ThemeId>(own);
  const last = wrapYear(now);
  // The one that is running: from 18:00 on 31 December its wrap is there.
  const year = Math.max(RULES.wrap.firstYear, Number(today.slice(0, 4)));
  const running = !last || last < year;
  const y = useYear(running ? year : null, own);
  const hidden = useHidden();
  const pictures = cardsOf(hidden ? onlyMineYear(exampleYear(world)) : exampleYear(world)).length;
  const past = last ? Array.from({ length: last - RULES.wrap.firstYear + 1 }, (_, i) => last - i) : [];
  return (
    <ListPage title="Your year" sub={running ? String(year) : undefined} back="/me" picture="home" cols="6fr 6fr">
      {running && (
        <Card label={`Your year ${year}`} title={daysIn(year, today) ? 'It is being written' : 'It starts on 1 January'}>
          <p>{yearLine(year, y ?? null, daysIn(year, today))}</p>
          {!!y?.chapters && <p>{chapterCount(y.chapters)} of manga and comics.</p>}
        </Card>
      )}
      {past.length > 0 && (
        <Card label="Your years">
          {past.map((p) => <Past key={p} year={p} world={own} />)}
        </Card>
      )}
      <Card title="See an example">
        <p>{spelled(pictures)} pictures with made-up numbers, in the world you pick.</p>
        <div className={css.example}>
          <Chips label="The world" value={world} options={WORLDS} onChange={setWorld} />
          <Btn to={`/year/example?world=${world}`} icon="play">Watch it</Btn>
        </div>
      </Card>
    </ListPage>
  );
}
function Past({ year, world }: { year: number; world: ThemeId }) {
  const y = useYear(year, world);
  const hidden = useHidden();
  return <GoRow icon="star" title={String(year)} note={y ? yearName(hidden ? onlyMineYear(y) : y) : undefined} to={`/year/${year}`} />;
}
