// "Why things slip" at /me/why, [152]: the last twelve weeks, a dashed line where something was changed,
// what he tried with what came of it, and all of it in plain sentences to take into a conversation.
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { IDEA_ICONS, REASON, STACK } from '../../content/why';
import { db, type Try } from '../../data/db';
import { useNow, useRewards, useSettings, useSlips, useTodayKey, useTries } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { hoursOf } from '../../data/settings';
import { stopTry } from '../../data/triesRepo';
import { addDays } from '../../rules/day';
import { asText, behind, changeLines, dayMonth, movedWords, readSaid, stonesOf, talkDayName, TREND_WORDS, trendOf, tryWords, weekBars, type WeekBar } from '../../rules/slipWeeks';
import { ideaOf, isOn, titleOf, TRY } from '../../rules/tries';
import { count } from '../../rules/words';
import { useWide } from '../../theme/useWide';
import { useFeedback } from '../feedback';
import mentor from '../mentor/mentor.module.css';
import { SwitchRow } from '../settings/parts';
import { Dot } from './WhyScreen';
import css from './why.module.css';
import { hmToMin } from '../../rules/route';
import { span12, time12 } from '../../rules/clock12';

/** The bars: so high at most, and one slip at most this much. */
const HIGH = 132;
const ONE = 10.6;
const GAP = 2.5;

export function WhyPage() {
  const now = useNow(60_000).getTime();
  const { talkDay } = useSettings();
  const slips = useSlips();
  const tries = useTries();
  const wide = useWide();
  const minute = Math.floor(now / 60_000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bars = useMemo(() => weekBars(slips, minute * 60_000, talkDay), [slips, talkDay, minute]);
  const lines = changeLines(bars, tries);
  const trend = trendOf(bars);
  return (
    <ListPage title="Why things slip" sub="The last 12 weeks" back="/me/time" picture="home" high cols="6fr 5fr 4fr">
      <Card title={TREND_WORDS[trend].replace('{day}', talkDayName(talkDay))} className={css.chart}>
        <Weeks bars={bars} lines={lines} />
      </Card>
      <Tried tries={tries} lines={lines} />
      <TakeIt bars={bars} tries={tries} wide={wide} />
    </ListPage>
  );
}

const sum = (b: WeekBar) => count(b.n + b.without, 'thing', 'things');
function Weeks({ bars, lines }: { bars: WeekBar[]; lines: { at: number; id: string }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const most = Math.max(1, ...bars.map((b) => b.n));
  const kinds = Math.max(1, ...bars.map((b) => STACK.filter((r) => b.by[r]).length));
  const one = Math.min(ONE, (HIGH - (kinds - 1) * GAP) / most);
  const there = STACK.filter((r) => bars.some((b) => b.by[r]));
  const without = bars.reduce((s, b) => s + b.without, 0);
  const shown = bars.find((b) => b.end === open) ?? null;
  return (
    <>
      <div className={css.weeks} role="group" aria-label="Week by week, the oldest first">
        {bars.map((b, i) => (
          <button
            key={b.end}
            type="button"
            className={css.week}
            onClick={() => setOpen(b.end)}
            aria-label={`${i === bars.length - 1 ? 'This week' : `The week to ${dayMonth(b.end)}`}: ${b.n + b.without ? `${sum(b)}. ${stonesOf(b.slips).map((s) => `${REASON[s.code].short} ${s.n}`).join(', ')}` : 'nothing slipped'}`}
          >
            {b.n ? STACK.filter((r) => b.by[r]).map((r) => <i key={r} style={{ height: b.by[r]! * one, background: `var(--why-${r})` }} />) : <i className={css.nothing} />}
          </button>
        ))}
        {lines.map((l) => (
          <span key={l.id} className={css.change} style={{ left: `calc((100% + 7px) * ${l.at / bars.length} - 4.5px)` }} aria-hidden />
        ))}
      </div>
      <div className={css.ends} aria-hidden>
        <span>12 weeks ago</span>
        <span>this week</span>
      </div>
      {there.length > 0 && (
        <p className={css.legend} aria-hidden>
          {there.map((r) => (
            <span key={r}>
              <i style={{ background: `var(--why-${r})` }} />
              {REASON[r].short}
            </span>
          ))}
        </p>
      )}
      {without > 0 && <p className={css.quiet}>And {without} without a reason.</p>}
      <Sheet open={!!shown} title={shown ? (shown.end === bars.at(-1)!.end ? 'This week' : `The week to ${dayMonth(shown.end)}`) : ''} onClose={() => setOpen(null)}>
        {shown && <OneWeek b={shown} />}
      </Sheet>
    </>
  );
}

/** A week in words and numbers: the reasons, and what is behind each. */
function OneWeek({ b }: { b: WeekBar }) {
  const stones = stonesOf(b.slips);
  const rest = behind(b.slips.filter((s) => !s.reason));
  if (!b.slips.length) return <p className={ui.muted}>Nothing slipped, or nothing was written down.</p>;
  return (
    <div className={css.one}>
      {stones.map((s) => (
        <section key={s.code}>
          <h3>
            <Dot of={s.code} />
            <span>{s.words}</span>
            <b>{s.n}</b>
          </h3>
          <Lines of={behind(b.slips.filter((x) => x.reason === s.code))} />
        </section>
      ))}
      {rest.length > 0 && (
        <section>
          <h3>
            <span>Without a reason</span>
            <b>{b.without}</b>
          </h3>
          <Lines of={rest} />
        </section>
      )}
    </div>
  );
}
const Lines = ({ of }: { of: ReturnType<typeof behind> }) => (
  <ul>
    {of.map((x) => (
      <li key={x.task_id}>
        <span>{x.title}</span>
        <small>{movedWords(x.moved)}</small>
      </li>
    ))}
  </ul>
);

/** What he tried and what came of it; a tap says what it does, and stops it. */
function Tried({ tries, lines }: { tries: Try[]; lines: { id: string }[] }) {
  const today = useTodayKey();
  const settings = useSettings();
  const treats = useRewards();
  const report = useFeedback((s) => s.report);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  // What is on first, then the newest.
  const list = [...tries].sort((a, b) => Number(isOn(b)) - Number(isOn(a)) || b.started_on.localeCompare(a.started_on));
  const t = list.find((x) => x.id === open) ?? null;
  const does = (x: Try) =>
    x.idea === 'own'
      ? 'I say it to you in the morning.'
      : x.idea === 'own_hour'
        ? `${hourSpan(x.own_words ?? '16:00')} is yours. Nothing is planned or asked in it.`
        : x.idea === 'treat'
          ? `${treats.find((r) => r.id === x.own_words)?.name ?? 'Your treat'}, at its normal price, after something big.`
          : `${(ideaOf(x.idea)?.does ?? '').replace('{start}', time12(hoursOf(settings).work.start)).replace('{asks}', String(settings.asks.max + TRY.asks))}.`;
  const day = talkDayName(settings.talkDay);
  return (
    <Card title="What you tried">
      {!list.length && <p className={css.quiet}>Nothing yet. {settings.talkDay === null ? 'The talk about the week is off, in Settings under Reminders.' : `After a week with things to look at I ask you on ${day}, and you pick one.`}</p>}
      {(all ? list : list.slice(0, 5)).map((x) => {
        const icon = IDEA_ICONS[x.idea as keyof typeof IDEA_ICONS];
        return (
          <button key={x.id} type="button" className={css.tried} onClick={() => setOpen(x.id)}>
            {icon ? <Icon name={icon} size={25} /> : <b className={css.two}>2</b>}
            <span>
              {titleOf(x)}
              <small>{tryWords(x, lines, today)}</small>
            </span>
          </button>
        );
      })}
      {!all && list.length > 5 && (
        <button type="button" className={cx(css.tried, css.allOf)} onClick={() => setAll(true)}>
          And {list.length - 5} more
        </button>
      )}
      <Sheet open={!!t} title={t ? titleOf(t) : ''} onClose={() => setOpen(null)}>
        {t && (
          <>
            <p className={ui.muted}>
              {does(t)} {tryWords(t, [], today)}.
            </p>
            {t.before !== null && (
              <p className={cx(ui.muted, css.nums)}>
                Slipped because {REASON[t.reason as keyof typeof REASON]?.it ?? 'of it'}: {t.before} in the week before{t.after !== null ? `, ${t.after} after` : ''}.
              </p>
            )}
            {isOn(t) && (
              <Btn
                block
                size="lg"
                className={mentor.button}
                onClick={() => {
                  setOpen(null);
                  void stopTry(t.id).then((undo) => report(NOTHING, { text: 'Stopped. Everything is as it was.', undo }));
                }}
              >
                Stop it
              </Btn>
            )}
          </>
        )}
      </Sheet>
    </Card>
  );
}
const hourSpan = (hm: string) => span12(hmToMin(hm), hmToMin(hm) + 60);

/** Twelve weeks in plain sentences, for a conversation. The names of tasks only when he says so. */
function TakeIt({ bars, tries, wide }: { bars: WeekBar[]; tries: Try[]; wide: boolean }) {
  const today = useTodayKey();
  const [titles, setTitles] = useState(false);
  const [copied, setCopied] = useState(false);
  const from = addDays(bars[0].end, -7);
  const said = useLiveQuery(async () => (await db.day_facts.where('day').between(from, today, true, true).toArray()).filter((f) => f.kind === 'talk' && !f.deleted_at).map((f) => readSaid(f.value)), [from, today], []);
  const copy = () =>
    void navigator.clipboard.writeText(asText({ bars, tries, said, today, titles })).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  return (
    <Card title="To talk about it" className={wide ? css.take : undefined}>
      <p className={css.quiet}>These weeks in plain sentences: how many, why, and what you tried.</p>
      <SwitchRow label="With the names of tasks" on={titles} onChange={(on) => (setTitles(on), setCopied(false))} />
      <Btn block icon={copied ? 'tick' : undefined} className={css.copy} onClick={copy}>
        {copied ? 'Copied' : 'Copy as text'}
      </Btn>
    </Card>
  );
}
