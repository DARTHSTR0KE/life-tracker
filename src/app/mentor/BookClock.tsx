// "Read for 20 min" [56]: the same short clock for the book he is in. Nothing is counted but the pages.
import { useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { updateSettings } from '../../data/base';
import { startReadClock, stopReadClock } from '../../data/clocksRepo';
import { useBooks, useSettings } from '../../data/hooks';
import { clockOf } from '../../data/settings';
import { useEnded } from './useEnded';
import css from './mentor.module.css';
import { Ring } from './parts';

export function BookClock() {
  const { id } = useParams();
  const navigate = useNavigate();
  const settings = useSettings();
  const books = useBooks();
  const book = books.find((b) => b.id === id);
  const on = settings.reading?.book === id ? settings.reading : null;
  // From the watch it runs up, until he says so.
  const up = on?.min === null;
  const ended = useEnded(on?.min ? { started_at: on.started_at, planned_min: on.min } : null);
  const gone = books.length > 0 && !book;
  useEffect(() => {
    if (gone) void stopReadClock();
  }, [gone]);
  if (gone) return <Navigate to="/shelf" replace />;
  if (!book) return null;
  const min = clockOf(settings);
  const start = () => startReadClock(book.id, min);
  const stop = async () => {
    await stopReadClock();
    navigate(`/shelf/book/${book.id}`, { replace: true });
  };
  return (
    <CardPage picture="read" back={() => navigate('/')} label={book.title}>
      <div className={css.clock}>
        <Ring size={104} width={9} startedAt={on?.started_at ?? null} planned={on?.min ?? min} up={up} />
        <div>
          <h1>{book.title}</h1>
          <p className={css.line}>{ended ? 'Time well spent' : `You were on page ${book.current_page}`}</p>
        </div>
      </div>
      <Btn block size="lg" className={css.button} onClick={() => void stop()}>
        Which page are you on?
      </Btn>
      <div className={cx(css.links)}>
        {(!on || ended) && <TextLink onClick={() => void start()}>{on ? `Another ${min} min` : `Start, ${min} min`}</TextLink>}
        {on?.min && !ended && <TextLink onClick={() => void updateSettings({ reading: { ...on, min: on.min! + 10 } })}>10 more minutes</TextLink>}
      </div>
    </CardPage>
  );
}
