import { Card } from '../components/Card';
import { ScreenHeader } from '../components/ScreenHeader';
import { useVocab } from '../theme/themeStore';
import s from './screens.module.css';

const BOX_CLASS = [s.box1, s.box2, s.box3, s.box4];

export function TasksScreen() {
  const v = useVocab();
  return (
    <>
      <ScreenHeader eyebrow="Work · Personal" title={v.titles.tasks} />
      <div className={s.boxes}>
        {v.boxes.map((name, i) => (
          <div key={name} className={`${s.box} ${BOX_CLASS[i]}`}>
            {name}
          </div>
        ))}
      </div>
      <Card label={v.brainDump}>
        <p className={s.muted}>Quick notes land here. You can sort them later.</p>
      </Card>
    </>
  );
}
