import { IconBtn } from '../components/kit';
import ui from '../components/ui.module.css';
import { briefDay } from './useDay';
import css from './when.module.css';

/** The day something really has to be done by: apart from when you pick it up, and empty at first. */
export function DueField({ value, onChange }: { value: string | null; onChange: (day: string | null) => void }) {
  return (
    <div className={css.due}>
      <span className={ui.grow}>Has to be done by</span>
      <span className={`${ui.chip} ${css.field}`}>
        <span aria-hidden>{value ? briefDay(value) : 'No date'}</span>
        <input
          type="date"
          aria-label="Has to be done by"
          value={value ?? ''}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker();
            } catch {
              /* the field itself still works */
            }
          }}
          onChange={(e) => onChange(e.target.value || null)}
        />
      </span>
      {value && <IconBtn icon="close" size={18} label="No date" onClick={() => onChange(null)} />}
    </div>
  );
}
