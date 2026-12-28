// [43] Two questions, then one suggestion from his own shelf.
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Btn, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Chips } from '../../components/rows';
import { startReading } from '../../data/booksRepo';
import { startPlaying } from '../../data/gamesRepo';
import type { Series } from '../../data/db';
import { useNow, useSettings } from '../../data/hooks';
import { hoursOf } from '../../data/settings';
import { time12 } from '../../rules/clock12';
import { istClock } from '../../rules/day';
import { MOOD_WORDS } from '../../rules/liked';
import { mins, until } from '../../rules/myDay';
import { hasNew, pageWords } from '../../rules/comics';
import { RULES } from '../../rules/config';
import { freeOf, freeTimes, rankTonight, whyTonight, type FreeTime, type Mood, type Pickable, type Taste, type Why } from '../../rules/tonight';
import { useWide } from '../../theme/useWide';
import tasks from '../tasks/tasks.module.css';
import { About } from './BookPage';
import { Cover } from './Cover';
import { comicPath, comicPick, useComics } from './useComics';
import { feltOf, itemLine, itemPath, nextLine, pickable, useShelf, type Item } from './useShelf';
import css from './shelf.module.css';

/** Minutes until he sleeps, and what the third answer is called: near the end of the day, his own time. */
function useLeft() {
  const settings = useSettings();
  const now = useNow(60_000);
  const { sleep } = hoursOf(settings);
  const left = until(istClock(now).hour * 60 + istClock(now).minute, mins(sleep));
  const word = (t: FreeTime) => (t === 30 ? '30 min' : t === 60 ? '1 hour' : left < 4 * 60 ? `Until ${time12(sleep)}` : 'All evening');
  return { left, options: freeTimes(left).map((value) => ({ value, label: word(value) })) };
}
const WHY: Record<Exclude<Why, 'like_that' | 'for_a_change'>, string> = {
  one_chapter: 'You are in the middle of it. One chapter is enough.',
  know_the_way: 'You know where you are in it, so it asks little of you.',
  nearly_done: 'Only a little is left of it.',
  short: 'A short one. You could be through soon.',
  long: 'A big one, for when you have the time.',
  waited: 'It has waited the longest.',
  comic: 'One chapter, about five minutes.',
  issue: 'One issue, about ten minutes.',
};
const because = (p: Pickable, taste: Taste | null): string => {
  const why = whyTonight(p, taste);
  if (why === 'like_that') return `${MOOD_WORDS[p.felt!]}, like the last one you finished.`;
  if (why === 'for_a_change') return `${MOOD_WORDS[p.felt!]}, for a change.`;
  return WHY[why];
};

/** The two questions; on the laptop they stand in a card of Shelf. */
export function MoodForm({ wide }: { wide?: boolean }) {
  const navigate = useNavigate();
  const { left: min, options } = useLeft();
  const { lastFelt } = useShelf();
  const [picked, setFree] = useState<FreeTime | undefined>();
  const free = picked === undefined ? (min > 60 ? 60 : null) : picked;
  const [like, setLike] = useState<Taste['want'] | undefined>();
  const [mood, setMood] = useState<Mood>('easy');
  const left = wide ? 'Easy, or a proper one?' : 'How much is left in you?';
  return (
    <div className={wide ? css.wideMood : css.mood}>
      <Ask>How long have you got?</Ask>
      <Chips label="How long have you got?" value={free} options={wide && options.length > 2 ? options.slice(1) : options} onChange={setFree} />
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
      {/* The card on the laptop has room for two questions: the third is under the answer there. */}
      {lastFelt && !wide && (
        <>
          <Ask>
            {lastFelt.title} was {MOOD_WORDS[lastFelt.mood].toLowerCase()}
          </Ask>
          <Chips
            label="Like the last one?"
            value={like}
            options={[
              { value: 'same', label: 'More like that' },
              { value: 'other', label: 'Something else' },
            ]}
            onChange={(l) => setLike(l === like ? undefined : l)}
          />
        </>
      )}
      <Btn block size={wide ? undefined : 'lg'} className={tasks.save} onClick={() => navigate(`/shelf/find?free=${free ?? 'evening'}&mood=${mood}${like ? `&like=${like}` : ''}`)}>
        Find me one
      </Btn>
    </div>
  );
}

export function FindOne() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const s = useShelf();
  const c = useComics();
  const { left } = useLeft();
  const wide = useWide();
  const [at, setAt] = useState(0);
  const back = () => navigate('/shelf');
  const mood = params.get('mood');
  if (mood !== 'easy' && mood !== 'proper')
    return (
      <CardPage picture="rest" back={back} say="What are you in the mood for?">
        <MoodForm />
      </CardPage>
    );
  const free = freeOf(params.get('free') === '30' ? 30 : params.get('free') === 'evening' ? null : 60, left);
  const want = params.get('like');
  const taste: Taste | null = s.lastFelt && (want === 'same' || want === 'other') ? { want, felt: s.lastFelt.mood, pace: s.lastFelt.pace } : null;
  const all = [...s.onTheGo, ...s.next];
  const ranked = rankTonight<Pickable & { x?: Item; s?: Series }>([...all.map((x) => ({ ...pickable(x), ...feltOf(x, s.booksDone), x })), ...c.following.filter(hasNew).map((it) => ({ ...comicPick(it), s: it }))], free, mood, taste);
  if (!ranked.length)
    return (
      <CardPage picture="rest" back={back} say="The shelf is empty" sub="Put something on it, then I can find you one.">
        <Btn block size="lg" className={tasks.save} to="/shelf/add">
          Add one
        </Btn>
      </CardPage>
    );
  const pick = ranked[at % ranked.length];
  const others = (
    <div className={tasks.links}>
      {ranked.length > 1 && <TextLink onClick={() => setAt(at + 1)}>Another one</TextLink>}
      {wide && s.lastFelt && !taste && <TextLink onClick={() => (setAt(0), navigate(`/shelf/find?free=${params.get('free')}&mood=${mood}&like=same`, { replace: true }))}>More like {s.lastFelt.title}</TextLink>}
      <TextLink quiet onClick={() => (setAt(0), navigate('/shelf/find'))}>
        Ask me again
      </TextLink>
    </div>
  );
  if (pick.s)
    return (
      <CardPage key={pick.id} picture="read" back={back} say={`How about ${pick.s.title}?`}>
        <div className={css.about}>
          <Cover item={pick.s} w={96} />
          <div className={css.aboutText}>
            <p className={css.where}>{pageWords(pick.s, c.day, true).line}</p>
            <p className={css.say}>{because(pick, taste)}</p>
          </div>
        </div>
        <Btn block size="lg" className={tasks.save} onClick={() => navigate(comicPath(pick.s!), { replace: true })}>
          That one
        </Btn>
        {others}
      </CardPage>
    );
  const x: Item = pick.x!;
  const going = x.it.status === 'reading' || x.it.status === 'playing';
  const full = x.kind === 'game' && !going && s.playing.length >= RULES.game.maxPlaying;
  const start = async () => {
    if (!going) await (x.kind === 'book' ? startReading(x.it.id) : startPlaying(x.it.id));
    navigate(itemPath(x), { replace: true });
  };
  return (
    <CardPage key={x.it.id} picture={x.kind === 'book' ? 'read' : 'game'} back={back} say={`How about ${x.it.title}?`}>
      <About x={x} line={going ? itemLine(x) : nextLine(x)}>
        <p className={css.say}>{because(pick, taste)}</p>
      </About>
      <Btn block size="lg" className={tasks.save} disabled={full} onClick={() => void start()}>
        {going ? 'That one' : 'Start it'}
      </Btn>
      {full && <p className={css.aside}>Three games are on the go. Put one back on the shelf first.</p>}
      {others}
    </CardPage>
  );
}
