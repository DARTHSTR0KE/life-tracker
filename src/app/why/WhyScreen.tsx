// "Sunday, five minutes" at /why, [147] to [151]: what slipped this week, why, what those things have in
// common, and one thing to try. He can stop at any point; what he tapped so far is kept
// (docs/FEATURE-WHY-THINGS-SLIP.md § 2). The rules are in rules/slipWeeks.ts and rules/tries.ts.
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Chips, Option, Options } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { cap1, NO_BLAME, said, weekSays } from '../../content/mentor';
import { IDEA_ICONS, REASON } from '../../content/why';
import { db, type Slip, type Try } from '../../data/db';
import { factOf } from '../../data/factsRepo';
import { useRewards, useSettings, useSlips, useTodayKey, useTries } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { hoursOf } from '../../data/settings';
import { dropTry, judgeTry, noteTalk, startTry } from '../../data/triesRepo';
import { behind, countOf, DAYS, equalTop, inCommon, inWeek, movedWords, nextTalkDay, readSaid, stonesOf, talkOf, traitWords, TRAITS, type Slipped } from '../../rules/slipWeeks';
import { SLIP_REASONS, type SlipReason } from '../../rules/slips';
import { offer, saidOf, titleOf, TRY, weeksOn, type Idea, type IdeaCode } from '../../rules/tries';
import { tuckedLately } from '../../data/tuckRepo';
import { spelled } from '../../rules/words';
import { useThemeStore } from '../../theme/themeStore';
import { useFeedback } from '../feedback';
import { TimeValue } from '../settings/parts';
import mentor from '../mentor/mentor.module.css';
import { WhyCards } from '../WhySlipped';
import css from './why.module.css';
import { time12 } from '../../rules/clock12';

type Step = 'look' | 'stones' | 'common' | 'try';
const isReason = (x: string | null | undefined): x is SlipReason => SLIP_REASONS.some((r) => r.code === x);

interface Ctx {
  day: string;
  slips: Slip[];
  /** Where this talk is going. */
  go: (step: Step, of?: SlipReason, replace?: boolean) => void;
  back: () => void;
  /** It is over for this week: back to Today. */
  end: (text?: string, undo?: () => Promise<unknown>) => void;
}

/** What he comes in with stays the same until he is through, whatever he answers on the way. */
function useStart() {
  const day = useTodayKey();
  const { talkDay } = useSettings();
  const [key] = useState({ day });
  return useLiveQuery(async () => {
    const [slips, tries, over] = [await db.slips.toArray(), await db.tries.toArray(), readSaid(await factOf(key.day, 'talk')).over];
    return nextTalkDay(key.day, talkDay) === key.day ? talkOf({ day: key.day, talk: talkDay, slips, tries, both: [], over: !!over }) : null;
  }, [key, talkDay]);
}

export function WhyScreen() {
  const { step } = useParams();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const report = useFeedback((s) => s.report);
  const found = useStart();
  const [start, setStart] = useState<typeof found>(undefined);
  if (start === undefined && found !== undefined) setStart(found);
  const today = useTodayKey();
  const [day] = useState(today);
  const all = useSlips();
  const slips = useMemo(() => inWeek(all, day), [all, day]);
  // The slips are still being read.
  if (start === undefined || (start?.n && !slips.length)) return null;
  // Another day, or he had it already: what there is to see is on its page.
  if (start === null) return <Navigate to="/me/why" replace />;
  const go: Ctx['go'] = (to, of, replace = false) => navigate(`/why/${to}${of ? `?of=${of}` : ''}`, { replace });
  const end: Ctx['end'] = (text, undo) => {
    void noteTalk(day, { over: true });
    navigate('/');
    if (text) report(NOTHING, { text, undo });
  };
  const c: Ctx = { day, slips, go, back: () => navigate(-1), end };
  const of = sp.get('of');
  if (step === 'common' && isReason(of)) return <Common key={of} c={c} of={of} />;
  if (step === 'try' && isReason(of)) return <OneToTry key={of} c={c} of={of} />;
  if (step === 'stones') return <Week c={c} />;
  if (start.judge && !step) return <DidItHelp c={c} t={start.judge as Try} n={start.n} />;
  return <Look c={c} n={slips.length} />;
}

/* ---- [147] ---- */
function Look({ c, n }: { c: Ctx; n: number }) {
  const old = useLiveQuery(tuckedLately)?.ids.length ?? 0;
  const theme = useThemeStore((s) => s.theme);
  return (
    <CardPage picture="mentor" say={weekSays(theme, n)} sub={old ? `${NO_BLAME} ${spelled(old)} old ${old === 1 ? 'one went to Someday by itself' : 'ones went to Someday by themselves'}.` : NO_BLAME}>
      <Btn block size="lg" className={mentor.button} onClick={() => c.go('stones')}>
        Five minutes
      </Btn>
      <TextLink className={mentor.link} onClick={() => c.end()}>Not today</TextLink>
    </CardPage>
  );
}

/* ---- [148] ---- */
export const Dot = ({ of, className = css.dot }: { of: SlipReason; className?: string }) => <i className={className} style={{ background: `var(--why-${of})` }} aria-hidden />;

/** They have fallen into place once; coming back to them they lie there. */
let seen = '';
function Week({ c }: { c: Ctx }) {
  const stones = stonesOf(c.slips);
  // Nothing has a reason yet: he can still say what it was, one by one.
  const [naming, setNaming] = useState(!stones.length);
  const [arrive] = useState(() => seen !== c.day);
  const pick = (of: SlipReason) => {
    seen = c.day;
    void noteTalk(c.day, { reason: of });
    c.go('common', of);
  };
  const [latest] = useState({ pick });
  latest.pick = pick;
  const key = stones.map((s) => `${s.code}:${s.n}`).join(' ');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const out = useMemo(() => ({ list: stones, arrive, onTap: (of: SlipReason) => latest.pick(of) }), [key, arrive]);
  if (naming) return <Naming c={c} back={stones.length ? () => setNaming(false) : c.back} done={() => setNaming(false)} />;
  const top = equalTop(stones);
  const without = c.slips.filter((s) => !s.reason).length;
  const first = stones[0];
  const same = behind(c.slips.filter((s) => s.reason === first.code)).length === first.n;
  const say = top > 1 ? (top === stones.length ? 'A bit of everything' : `${spelled(top)} reasons, just as often`) : stones.length > 1 ? `Mostly, ${REASON[first.code].mostly}` : `Every time, ${REASON[first.code].it}`;
  return (
    <CardPage picture="wk_rocks" stones={out} back={c.back} say={say} sub={top > 1 ? 'Which one do you want to look at?' : 'Tap a stone to see what is in it.'}>
      <div className={css.reasons}>
        {stones.map((s) => (
          <button key={s.code} type="button" onClick={() => pick(s.code)}>
            <Dot of={s.code} />
            <span>{s.words}</span>
            <b>{s.n}</b>
            <Icon name="chev" size={18} />
          </button>
        ))}
      </div>
      {without > 0 && (
        <button type="button" className={css.without} onClick={() => setNaming(true)}>
          And {without} without a reason.
        </button>
      )}
      {top === 1 && (
        <Btn block size="lg" className={mentor.button} onClick={() => pick(first.code)}>
          {first.n === 1 ? 'Look at it' : same ? `Look at those ${spelled(first.n).toLowerCase()}` : 'Look at them'}
        </Btn>
      )}
    </CardPage>
  );
}

/** What slipped, with how often it has moved. Five, then the rest. */
function Things({ of, onOpen }: { of: readonly Slipped[]; onOpen?: (s: Slipped) => void }) {
  const [more, setMore] = useState(false);
  const shown = more ? of : of.slice(0, 5);
  return (
    <div className={css.things}>
      {shown.map((x) =>
        onOpen ? (
          <button key={x.task_id} type="button" onClick={() => onOpen(x)}>
            <span>{x.title}</span>
            <small>{movedWords(x.moved)}</small>
            <Icon name="chev" size={18} />
          </button>
        ) : (
          <div key={x.task_id}>
            <span>{x.title}</span>
            <small>{movedWords(x.moved)}</small>
          </div>
        ),
      )}
      {shown.length < of.length && (
        <button type="button" className={css.more} onClick={() => setMore(true)}>
          And {of.length - shown.length} more
        </button>
      )}
    </div>
  );
}

function Naming({ c, back, done }: { c: Ctx; back: () => void; done: () => void }) {
  const [asking, setAsking] = useState<Slip | null>(null);
  const [n, setN] = useState(0);
  const open = behind(c.slips.filter((s) => !s.reason));
  if (asking)
    return (
      <WhyCards
        slip={asking}
        onDone={(a) => {
          if (a) setN(n + 1);
          setAsking(null);
        }}
      />
    );
  return (
    <CardPage picture="chai" back={back} say={open.length ? 'What was it, with these?' : 'That was all of them'} sub={open.length ? 'Tap one and say. One or two are enough.' : undefined}>
      <Things of={open} onOpen={(x) => setAsking(x.last as Slip)} />
      {n > 0 && (
        <Btn block size="lg" className={mentor.button} onClick={done}>
          Go on
        </Btn>
      )}
      {!n && <TextLink className={mentor.link} onClick={() => c.end()}>Not today</TextLink>}
    </CardPage>
  );
}

/* ---- [149] ---- */
const OWN = 'own';
function Common({ c, of }: { c: Ctx; of: SlipReason }) {
  const items = useMemo(() => behind(c.slips.filter((s) => s.reason === of)), [c.slips, of]);
  const traits = inCommon(items);
  const [picked, setPicked] = useState<string | null>(null);
  const [own, setOwn] = useState('');
  // An address from before.
  if (!items.length) return <Navigate to="/why/stones" replace />;
  const say = items.length === 1 ? `What was it with ${said(items[0].title)}?` : `What do these ${spelled(items.length).toLowerCase()} have in common?`;
  const pick = (x: string | null) => {
    setPicked(x);
    if (x && x !== OWN) void noteTalk(c.day, { common: x });
  };
  const next = async () => {
    if (picked === OWN && own.trim()) await noteTalk(c.day, { common: own.trim() });
    c.go('try', of);
  };
  return (
    <CardPage picture="chai" back={c.back} say={say} sub={items.length === 1 ? cap1(movedWords(items[0].moved)) : undefined}>
      {items.length > 1 && <Things of={items} />}
      <Chips label={say} value={picked} options={[...traits.map((t) => ({ value: t as string | null, label: TRAITS.find((x) => x.code === t)!.words })), { value: OWN, label: 'Something else' }]} onChange={pick} />
      {picked === OWN && <input className={ui.input} style={{ marginTop: 12 }} value={own} onChange={(e) => setOwn(e.target.value)} onBlur={() => own.trim() && void noteTalk(c.day, { common: own.trim() })} placeholder="In your own words" aria-label="In your own words" maxLength={80} autoFocus />}
      <Btn block size="lg" className={mentor.button} onClick={() => void next()}>
        Next
      </Btn>
    </CardPage>
  );
}

/* ---- [150] ---- */
function OneToTry({ c, of }: { c: Ctx; of: SlipReason }) {
  const settings = useSettings();
  const tries = useTries();
  const treats = useRewards().filter((r) => !r.deleted_at);
  const navigate = useNavigate();
  const [idea, setIdea] = useState<IdeaCode | null>(null);
  const [hour, setHour] = useState('16:00');
  const [treat, setTreat] = useState<string | null>(null);
  const [mine, setMine] = useState(false);
  const [words, setWords] = useState('');
  // The three stay the same while he chooses.
  const three = useMemo(() => offer(of, tries), [of, tries]);
  const next = `next ${DAYS[new Date(`${c.day}T12:00:00Z`).getUTCDay()]}`;
  const start = async (code: IdeaCode, own: string | null) => {
    const id = await startTry({ idea: code, reason: of, own, day: c.day, before: countOf(c.slips, of, c.day) });
    c.end(`Until ${next}: ${titleOf({ idea: code, own_words: own })}`, () => dropTry(id));
  };
  if (mine)
    return (
      <CardPage key="own" picture="mentor" back={() => setMine(false)} say={`What do you want to try until ${next}?`} sub="I say it to you in the morning, and ask you how it went.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (words.trim()) void start('own', words.trim());
          }}
        >
          <input className={ui.input} style={{ marginTop: 14 }} value={words} onChange={(e) => setWords(e.target.value)} placeholder="In your own words" aria-label="In your own words" maxLength={80} autoFocus />
          <Btn block size="lg" type="submit" className={mentor.button} disabled={!words.trim()}>
            Try it for a week
          </Btn>
        </form>
      </CardPage>
    );
  const does = (i: Idea) => i.does.replace('{start}', hoursOf(settings).work.start && time12(hoursOf(settings).work.start)).replace('{asks}', String(settings.asks.max + TRY.asks));
  const chosen = three.find((i) => i.code === idea) ?? null;
  const ready = !!chosen && (chosen.needs !== 'treat' || !!treat);
  return (
    <CardPage picture="mentor" back={c.back} say={`Pick one thing to try until ${next}`} className={css.ideas}>
      <Options>
        {three.map((i) => {
          const icon = IDEA_ICONS[i.code];
          const on = i.code === idea;
          return (
            <Option key={i.code} icon={icon ?? undefined} start={icon ? undefined : <b className={css.two}>2</b>} small={does(i)} on={on} end={on && <Icon name="tick" size={20} />} onClick={() => setIdea(i.code)}>
              {i.title}
            </Option>
          );
        })}
      </Options>
      {chosen?.needs === 'hour' && (
        <div className={css.hour}>
          <span>Which hour?</span>
          <TimeValue label="Which hour?" value={hour} onChange={setHour} />
        </div>
      )}
      {chosen?.needs === 'treat' &&
        (treats.length ? (
          <Chips label="Which treat?" value={treat} options={treats.slice(0, 6).map((t) => ({ value: t.id as string | null, label: t.name }))} onChange={setTreat} />
        ) : (
          <TextLink className={mentor.link} onClick={() => navigate('/me/treats')}>Add a treat first</TextLink>
        ))}
      <Btn block size="lg" className={mentor.button} disabled={!ready} onClick={() => chosen && void start(chosen.code, chosen.needs === 'hour' ? hour : chosen.needs === 'treat' ? treat : null)}>
        Try it for a week
      </Btn>
      <TextLink className={mentor.link} onClick={() => setMine(true)}>Something of my own</TextLink>
    </CardPage>
  );
}

/* ---- [151] ---- */
/** So many stones have room in a row; the number says the rest. */
const ROW = 20;
function Bar({ label, n, of }: { label: string; n: number; of: SlipReason }) {
  return (
    <div className={css.bar}>
      <span>{label}</span>
      <span className={n > 5 ? css.many : undefined} aria-hidden>
        {Array.from({ length: Math.min(n, ROW) }, (_, i) => (
          <Dot key={i} of={of} className={css.stone} />
        ))}
      </span>
      <b>{n}</b>
    </div>
  );
}

function DidItHelp({ c, t, n }: { c: Ctx; t: Try; n: number }) {
  const of = t.reason as SlipReason;
  const now = countOf(c.slips, of, c.day);
  const [picked, setPicked] = useState<'keep' | 'else' | 'stop' | null>(null);
  const say = async (verdict: 'keep' | 'else' | 'stop') => {
    if (picked) return;
    setPicked(verdict);
    await judgeTry(t.id, verdict, now, c.day);
    if (verdict === 'else') return c.go('try', of, true);
    if (n >= 3) return c.go('stones', undefined, true);
    c.end(verdict === 'keep' ? `${cap1(titleOf(t))} stays on` : 'Stopped. Everything is as it was.');
  };
  const once = weeksOn({ started_on: t.started_on, ends_on: c.day }) <= 1;
  return (
    <CardPage picture="chai" back={() => c.back()} say={`Did ${saidOf(t)} help?`}>
      <div className={css.bars}>
        <Bar label={once ? 'Last week' : 'Before'} n={t.before ?? 0} of={of} />
        <Bar label="This week" n={now} of={of} />
      </div>
      <p className={css.because}>Slipped because {REASON[of]?.it ?? traitWords(of)}</p>
      <Options>
        <Option icon="ok" on={picked === 'keep'} end={picked === 'keep' && <Icon name="tick" size={20} />} onClick={() => void say('keep')}>Yes, keep it</Option>
        <Option icon="swap" on={picked === 'else'} end={picked === 'else' && <Icon name="tick" size={20} />} onClick={() => void say('else')}>A bit, try something else</Option>
        <Option icon="no" on={picked === 'stop'} end={picked === 'stop' && <Icon name="tick" size={20} />} onClick={() => void say('stop')}>No, stop it</Option>
      </Options>
    </CardPage>
  );
}
