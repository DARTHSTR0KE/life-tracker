import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn } from '../components/kit';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { SpecialDay } from '../data/db';
import { useSettings } from '../data/hooks';
import { startLive, updateSpecialDay } from '../data/specialDaysRepo';
import { partnerName } from '../rules/partner';

/** Tonight's movie night: together or apart, the film, the time, and Start. */
export function MovieSheet({ day, onClose }: { day: SpecialDay; onClose: () => void }) {
  const navigate = useNavigate();
  const partner = partnerName(useSettings().partnerName);
  const [apart, setApart] = useState(day.apart);
  const [film, setFilm] = useState(day.film ?? '');
  const [time, setTime] = useState(day.time ?? '21:00');
  const save = () => updateSpecialDay(day.id, { apart, film: film.trim() || null, time });
  return (
    <Sheet open title="Movie night" onClose={onClose}>
      <div className={ui.stack}>
        <Segmented
          label="Together or apart"
          value={apart ? 'apart' : 'together'}
          onChange={(x) => setApart(x === 'apart')}
          options={[
            { value: 'together', label: 'Together' },
            { value: 'apart', label: 'Apart' },
          ]}
        />
        <label>
          <span className={ui.label} style={{ marginTop: 0 }}>
            Film
          </span>
          <input className={ui.input} value={film} onChange={(e) => setFilm(e.target.value)} placeholder="Still deciding" maxLength={80} />
        </label>
        <label>
          <span className={ui.label} style={{ marginTop: 0 }}>
            Time
          </span>
          <input className={ui.input} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <Btn
          block
          icon="film"
          onClick={async () => {
            await save();
            await startLive(day.id);
            onClose();
            navigate(`/live/${day.id}`);
          }}
        >
          Start now
        </Btn>
        <Btn ghost block onClick={() => void save().then(onClose)}>
          Save
        </Btn>
        <p className={ui.faint}>With {partner}. Reminders stay quiet for 3 hours once you start.</p>
      </div>
    </Sheet>
  );
}
