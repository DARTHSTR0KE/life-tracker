// The last card, [144]: one picture to keep, and one for Ar with only what they did together.
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { useHidden } from '../../data/onlyMine';
import { posterForAr, posterOf, type PosterWords } from '../../content/year';
import type { Year } from '../../rules/year';
import { savePicture, type FileSaved } from '../../platform/saveFile';
import { isAndroid } from '../../platform/native';
import { drawPoster, posterFile } from './poster';
import { filmOut } from './scenes';
import { WrapFilm } from './WrapFilm';
import css from './year.module.css';

/** Whose picture is shown; on the laptop it hangs on the other side of the window. */
const useWhose = create<{ hers: boolean }>()(() => ({ hers: false }));
const wordsOf = (y: Year, hers: boolean): PosterWords => (hers ? posterForAr(y) : posterOf(y));

export function Poster({ y, held, still }: { y: Year; held: boolean; still: boolean }) {
  const hidden = useHidden();
  const hers = useWhose((s) => s.hers) && !hidden;
  const over = useRef<HTMLCanvasElement>(null);
  const words = wordsOf(y, hers);
  useEffect(() => {
    if (over.current) void drawPoster(over.current, wordsOf(y, hers), y.world);
  }, [y, hers]);
  return (
    <div className={css.poster} role="img" aria-label={`${words.year}. ${words.name}. ${words.cells.map((c) => `${c.n} ${c.words}`).join(', ')}.`}>
      <div className={css.hero}>
        <WrapFilm key={words.picture} out={filmOut(words.picture, 'day', y.world)} held={held} still={still} />
      </div>
      <canvas ref={over} />
    </div>
  );
}

const SAVED: Record<FileSaved, string> = { saved: isAndroid() ? 'It is in your pictures now' : 'Saved', asked: 'It is in your downloads', no: '' };

export function Keep({ y, held, still, wide }: { y: Year; held: boolean; still: boolean; wide: boolean }) {
  const hidden = useHidden();
  const hers = useWhose((s) => s.hers) && !hidden;
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState('');
  useEffect(() => () => useWhose.setState({ hers: false }), []);
  const other = () => {
    useWhose.setState({ hers: !hers });
    setLine('');
  };
  const save = async () => {
    setBusy(true);
    const done = await posterFile(wordsOf(y, hers), y.world).then((f) => savePicture(`${hers ? 'our-year' : 'my-year'}-${y.year}.png`, f), () => null);
    setBusy(false);
    setLine(done === null ? 'That didn’t work. Try it once more' : SAVED[done]);
  };
  return (
    <div className={css.keep}>
      {wide ? <h1 className={css.title}>One picture to keep</h1> : <Poster y={y} held={held} still={still} />}
      <div className={css.save}>
        <button className={css.go} onClick={() => void save()} disabled={busy}>
          <Icon name="save" size={22} bold />
          {hers ? 'Save this one for Ar' : 'Save this picture'}
        </button>
        {!hidden && (
          <button className={cx(css.go, css.alt)} onClick={other} aria-pressed={hers}>
            {!hers && <Icon name="us" size={22} bold />}
            {hers ? 'Back to yours' : 'Make one for Ar'}
          </button>
        )}
        <p role="status">{line || (hidden ? '' : 'Only your days together go on hers')}</p>
      </div>
    </div>
  );
}
