// One manga, manhwa or comic: the next chapter, where he is, and when new ones come (docs/FEATURE-COMICS.md § 18).
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Btn, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Chips, GoRow, Row, Stepper } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { Series } from '../../data/db';
import { useGone, useNow } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { chaptersRead, followAgain, putAside, removeSeries, restoreSeries, setChapter, setKind, setLink, setOut, setTell, setWeekday } from '../../data/seriesRepo';
import { openLink } from '../../platform/links';
import { canRead, chapterNo, dayName, kindName, pageWords, parseChapter, seriesFinishPoints, SERIES_KINDS, sourcePage, waiting, wordFor } from '../../rules/comics';
import { useFeedback } from '../feedback';
import { ForYesterday } from '../ForYesterday';
import tasks from '../tasks/tasks.module.css';
import { istClock } from '../../rules/day';
import { longDate } from './BookPage';
import { Cover } from './Cover';
import { useDraft } from './useDraft';
import { readLabel, useComics, type Comics } from './useComics';
import css from './shelf.module.css';

export const WEEKDAYS: readonly { value: number; label: string }[] = [
  ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ value: i + 1, label })),
  { value: 0, label: 'No fixed day' },
];
/** What he can type for a chapter: figures and one point or comma. */
export const chapterText = (t: string): string => t.replace(/[^\d.,]/g, '').slice(0, 7);

export function ComicPage() {
  const { id = '' } = useParams();
  const c = useComics();
  const s = c.find(id);
  const gone = useGone('series', id);
  if (!s) return gone ? <Navigate to="/shelf" replace /> : null;
  return <TheSeries key={id} c={c} s={s} />;
}

type Asking = 'day' | 'link' | 'out' | 'kind' | null;
function TheSeries({ c, s }: { c: Comics; s: Series }) {
  const navigate = useNavigate();
  const report = useFeedback((f) => f.report);
  const evening = istClock(useNow(60_000)).hour >= 17;
  const [more, setMore] = useState(false);
  const [asking, setAsking] = useState<Asking>(null);
  const [pts, setPts] = useState(seriesFinishPoints(0));
  useEffect(() => void chaptersRead(s.id).then((n) => setPts(seriesFinishPoints(n))), [s.id, s.chapter]);
  const at = useDraft({ now: s.chapter, read: parseChapter, clean: chapterText, save: (n) => setChapter(s.id, n) });
  const back = () => navigate('/shelf');
  const done = () => setAsking(null);
  const { line, say } =
    s.status === 'finished'
      ? { line: `Finished on ${longDate(s.finished_at ?? c.day)}`, say: s.author ?? '' }
      : s.status === 'aside'
        ? { line: 'Put aside', say: 'It keeps your place, and I don’t look for new ones.' }
        : pageWords(s, c.day, evening);
  const through = s.ended && !waiting(s);
  const word = wordFor(s).toLowerCase();
  const site = sourcePage(s);
  const finish = async () => {
    await at.save();
    await c.finish(s);
    back();
  };
  const read = async () => {
    await at.save();
    await c.read(s);
  };
  const aside = async () => {
    await putAside(s.id);
    report(NOTHING, { text: `${s.title} is put aside`, undo: () => followAgain(s.id) });
    back();
  };
  return (
    <CardPage picture="read" back={back} say={s.title}>
      <div className={css.about}>
        <Cover item={s} w={96} />
        <div className={css.aboutText}>
          <p className={css.where}>{line}</p>
          {say && <p className={css.say}>{say}</p>}
        </div>
      </div>
      {s.status !== 'finished' && (
        <div className={css.set}>
          <Row title="I’ve read up to">
            <Stepper
              label="I’ve read up to"
              value={<input className={css.pageNow} inputMode="decimal" aria-label="I’ve read up to" {...at.field} />}
              less={at.at > 0 ? () => at.set(Math.ceil(at.at) - 1) : null}
              more={() => at.set(Math.floor(at.at) + 1)}
            />
          </Row>
          {s.status === 'following' && <ForYesterday />}
        </div>
      )}
      {canRead(s) && (
        <Btn block size="lg" className={tasks.save} onClick={() => void read()}>
          {readLabel({ ...s, chapter: at.at })}
        </Btn>
      )}
      {s.status === 'following' && through && (
        <Btn block size="lg" className={tasks.save} onClick={() => void finish()}>
          Finished it, +{pts}
        </Btn>
      )}
      {s.status !== 'following' && (
        <Btn block size="lg" className={tasks.save} onClick={() => void followAgain(s.id)}>
          Follow it again
        </Btn>
      )}
      <div className={tasks.links}>
        {s.link && <TextLink onClick={() => void openLink(s.link!)}>Open where I read it</TextLink>}
        <TextLink quiet onClick={() => setMore(!more)}>
          {more ? 'Less' : 'More'}
        </TextLink>
      </div>
      {more && (
        <div className={css.more}>
          {s.author && <Row title="By">{<span className={css.sub}>{s.author}</span>}</Row>}
          <GoRow line title="New ones come on" note={s.weekday ? dayName(s.weekday) : 'Not set'} onClick={() => setAsking('day')} />
          <GoRow line title="Tell me when one is out" note={s.tell ? 'On' : 'Off'} onClick={() => void setTell(s.id, !s.tell)} />
          <GoRow line title="Where I read it" note={s.link ? 'Set' : 'Not set'} onClick={() => setAsking('link')} />
          <GoRow line title="The newest one out" note={s.chapters_out ?? 'Not known'} onClick={() => setAsking('out')} />
          <GoRow line title="What it is" note={kindName(s.kind)} onClick={() => setAsking('kind')} />
          {s.status === 'following' && <GoRow line plain title="Put it aside" onClick={() => void aside()} />}
          {s.status !== 'finished' && !through && <GoRow line plain title="It has ended, I’m through" onClick={() => void finish()} />}
          <GoRow
            line
            plain
            title="Take it off the shelf"
            onClick={async () => {
              await removeSeries(s.id);
              report(NOTHING, { text: 'Taken off the shelf', undo: () => restoreSeries(s.id) });
              back();
            }}
          />
          {site && (
            <TextLink quiet className={css.source} onClick={() => void openLink(site.url)}>
              Name, cover and numbers from {site.name}
            </TextLink>
          )}
        </div>
      )}
      <Sheet open={asking === 'day'} title="New ones come on" onClose={done}>
        <Chips label="New ones come on" value={s.weekday ?? 0} options={WEEKDAYS} onChange={(d) => (void setWeekday(s.id, d || null), done())} />
      </Sheet>
      <Sheet open={asking === 'kind'} title="What is it?" onClose={done}>
        <Chips label="What is it?" value={s.kind} options={SERIES_KINDS} onChange={(k) => (void setKind(s.id, k), done())} />
      </Sheet>
      <LineSheet
        open={asking === 'link'}
        title="Where I read it"
        initial={s.link ?? ''}
        placeholder="https://"
        mode="url"
        note="Only for you: it opens this address in your browser."
        wrong="It has to begin with https://"
        onClose={done}
        onSave={(t) => setLink(s.id, t)}
      />
      <LineSheet
        open={asking === 'out'}
        title={`The newest ${word} out`}
        initial={s.chapters_out === null ? '' : String(s.chapters_out)}
        placeholder="Empty: I don’t know"
        mode="decimal"
        note={s.source_out !== null ? 'Not out in your language yet? What you set holds until there is a newer one.' : undefined}
        wrong="Just a number, like 87 or 12.5"
        onClose={done}
        onSave={async (t) => {
          const n = t.trim() ? parseChapter(t) : null;
          if (t.trim() && n === null) return false;
          await setOut(s.id, n === null ? null : chapterNo(n));
          return true;
        }}
      />
    </CardPage>
  );
}

/** One line to type, saved with Enter; false: it can't be that. */
function LineSheet({ open, title, initial, placeholder, mode, note, wrong, onClose, onSave }: { open: boolean; title: string; initial: string; placeholder: string; mode: 'url' | 'decimal'; note?: string; wrong: string; onClose: () => void; onSave: (t: string) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const [no, setNo] = useState(false);
  useEffect(() => {
    if (open) (setText(initial), setNo(false));
  }, [open, initial]);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={async (e) => {
          e.preventDefault();
          if (await onSave(text)) onClose();
          else setNo(true);
        }}
      >
        <input className={ui.input} inputMode={mode} autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} value={text} placeholder={placeholder} aria-label={title} onChange={(e) => (setText(mode === 'decimal' ? chapterText(e.target.value) : e.target.value), setNo(false))} />
        <Btn type="submit" block>
          Save
        </Btn>
        {(no || note) && (
          <p className={ui.faint} role={no ? 'status' : undefined}>
            {no ? wrong : note}
          </p>
        )}
      </form>
    </Sheet>
  );
}
