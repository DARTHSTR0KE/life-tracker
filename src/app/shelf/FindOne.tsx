// [43] Two questions, then one suggestion from his own shelf.
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Btn, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Chips } from '../../components/rows';
import { startReading } from '../../data/booksRepo';
import { startPlaying } from '../../data/gamesRepo';
import { RULES } from '../../rules/config';
import { rankTonight, whyTonight, type FreeTime, type Mood, type Why } from '../../rules/tonight';
import tasks from '../tasks/tasks.module.css';
import { About } from './BookPage';
import { itemLine, itemPath, nextLine, pickable, useShelf, type Item } from './useShelf';
import css from './shelf.module.css';

const FREE: { value: FreeTime; label: string }[] = [
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
  { value: null, label: 'All evening' },
];
const WHY: Record<Why, string> = {
  one_chapter: 'You are in the middle of it. One chapter is enough.',
  know_the_way: 'You know where you are in it, so it asks little of you.',
  nearly_done: 'Only a little is left of it.',
  short: 'A short one. You could be through soon.',
  long: 'A big one, for when you have the time.',
  waited: 'It has waited the longest.',
};

/** The two questions; on the laptop they stand in a card of Shelf. */
export function MoodForm({ wide }: { wide?: boolean }) {
  const navigate = useNavigate();
  const [free, setFree] = useState<FreeTime>(60);
  const [mood, setMood] = useState<Mood>('easy');
  const left = wide ? 'Easy, or a proper one?' : 'How much is left in you?';
  return (
    <div className={wide ? css.wideMood : css.mood}>
      <Ask>How long have you got?</Ask>
      <Chips label="How long have you got?" value={free} options={wide ? FREE.slice(1) : FREE} onChange={setFree} />
      <Ask>{left}</Ask>
      <Chips
        label={left}
        value={mood}
        options={[
          { value: 'easy', label: wide ? 'Easy' : 'Not much' },
          { value: 'proper', label: wide ? 'Proper' : 'Plenty' },
        ]}
        onChange={(m) => setMood(m)}
      />
      <Btn block size={wide ? undefined : 'lg'} className={tasks.save} onClick={() => navigate(`/shelf/find?free=${free ?? 'evening'}&mood=${mood}`)}>
        Find me one
      </Btn>
    </div>
  );
}

export function FindOne() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const s = useShelf();
  const [at, setAt] = useState(0);
  const back = () => navigate('/shelf');
  const mood = params.get('mood');
  if (mood !== 'easy' && mood !== 'proper')
    return (
      <CardPage picture="rest" back={back} say="What are you in the mood for?">
        <MoodForm />
      </CardPage>
    );
  const free: FreeTime = params.get('free') === '30' ? 30 : params.get('free') === 'evening' ? null : 60;
  const all = [...s.onTheGo, ...s.next];
  const ranked = rankTonight(all.map((x) => ({ ...pickable(x), x })), free, mood);
  if (!ranked.length)
    return (
      <CardPage picture="rest" back={back} say="The shelf is empty" sub="Put a book or a game on it, then I can find you one.">
        <Btn block size="lg" className={tasks.save} to="/shelf/add">
          Add one
        </Btn>
      </CardPage>
    );
  const pick = ranked[at % ranked.length];
  const x: Item = pick.x;
  const going = x.it.status === 'reading' || x.it.status === 'playing';
  const full = x.kind === 'game' && !going && s.playing.length >= RULES.game.maxPlaying;
  const start = async () => {
    if (!going) await (x.kind === 'book' ? startReading(x.it.id) : startPlaying(x.it.id));
    navigate(itemPath(x), { replace: true });
  };
  return (
    <CardPage key={x.it.id} picture={x.kind === 'book' ? 'read' : 'game'} back={back} say={`How about ${x.it.title}?`}>
      <About x={x} line={going ? itemLine(x) : nextLine(x)}>
        <p className={css.say}>{WHY[whyTonight(pick)]}</p>
      </About>
      <Btn block size="lg" className={tasks.save} disabled={full} onClick={() => void start()}>
        {going ? 'That one' : 'Start it'}
      </Btn>
      {full && <p className={css.aside}>Three games are on the go. Put one back on the shelf first.</p>}
      <div className={tasks.links}>
        {ranked.length > 1 && <TextLink onClick={() => setAt(at + 1)}>Another one</TextLink>}
        <TextLink quiet onClick={() => (setAt(0), navigate('/shelf/find'))}>
          Ask me again
        </TextLink>
      </div>
    </CardPage>
  );
}
