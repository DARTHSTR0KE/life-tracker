// [32] The day went another way: the old plan is gone, and one small thing that fits is enough. Never red.
import { useNavigate } from 'react-router-dom';
import { CardPage } from '../../components/Page';
import { Option, Options } from '../../components/rows';
import { cap1, said, SAY } from '../../content/mentor';
import { useSeries, useTodayKey } from '../../data/hooks';
import { closeAsk } from '../../data/mentorRepo';
import { forAGap } from '../../rules/comics';
import { because, dur, gapTask, MENTOR, real, theEvent } from '../../rules/mentor';
import { useRun } from './run';
import { useMentor } from './useMentor';
import { say12 } from '../../rules/clock12';

export function FitsScreen() {
  const m = useMentor();
  const run = useRun(m);
  const series = useSeries();
  const today = useTodayKey();
  const navigate = useNavigate();
  const one = m.lead().one;
  const next = m.day.events.find((e) => e.from > m.now);
  const until = Math.min(m.clock, (next ? (next.leave ?? next.from) : m.day.end) - m.now);
  const small = gapTask(
    Math.max(until, 5),
    m.tasks.filter((t) => t.est > MENTOR.quick && t.id !== one?.id),
    m.past,
  );
  const leave = (to: string) => (void closeAsk(), navigate(to));
  // Nothing small to do: one chapter fits into five minutes.
  const chapter = small ? null : forAGap(series, today);
  return (
    <CardPage
      picture="chai"
      back={() => leave('/')}
      say={SAY.slip[m.world]}
      sub={`It’s ${say12(m.now)}.${next ? ` ${cap1(theEvent(next.title))} is at ${say12(next.from)}.` : ''} The old plan is gone. One thing is enough.`}
    >
      <Options>
        {small && (
          <Option icon="tick" small={`${dur(real(small, m.past))}, and it’s finished`} onClick={() => void run.start(small.id, run.length(small), { enough: null })}>
            {said(small.title)}
          </Option>
        )}
        {chapter && (
          <Option icon="shelf" small={`${chapter.title}, about ${dur(chapter.min)}`} onClick={() => leave(`/shelf/comic/${chapter.id}`)}>
            Read {chapter.name.toLowerCase()}
          </Option>
        )}
        {one && (
          <Option icon="glass" small={cap1(because(one))} onClick={() => void run.start(one.id, run.length(one), { enough: real(one, m.past) > m.clock ? 'part' : null })}>
            {run.length(one)} minutes on {said(one.title)}
          </Option>
        )}
        <Option icon="forward" onClick={() => leave('/goodnight')}>
          Nothing. Start fresh tomorrow
        </Option>
      </Options>
    </CardPage>
  );
}
