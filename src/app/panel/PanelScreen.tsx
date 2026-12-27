// The pop-up of the Windows app, always on top: open, or the small strip, and the mentor when there is
// something to ask or to hold. Also works in a browser at #/panel.
import { useEffect, useRef, useState } from 'react';
import { ensureSeeded } from '../../data/base';
import { noteAsk, takeBreak } from '../../data/mentorRepo';
import { useFocusSessions, useSpecialDays } from '../../data/hooks';
import { breakOf } from '../../data/settings';
import { onDesktopEvent } from '../../platform/desktop';
import { pausedUntil, pauseNudges } from '../../platform/nudgeLog';
import { RULES } from '../../rules/config';
import { MENTOR } from '../../rules/mentor';
import { TOAST_MS, UNDO_MS } from '../../rules/moments';
import { continuousFocusMin, focusRunStart, type PanelShow } from '../../rules/panel';
import { orderedSteps } from '../../rules/steps';
import { movieNightPause } from '../../rules/specialDays';
import { ACT_LABEL } from '../../rules/deck';
import { useLight } from '../../theme/light';
import { money, useThemeStore, useVocab } from '../../theme/themeStore';
import { useFeedback } from '../feedback';
import { whenBack } from '../taskLabels';
import { useDeck } from '../useDeck';
import { usePictureNow } from '../usePictureNow';
import { doingOf } from '../mentor/run';
import { useMentorPage } from '../mentor/tell';
import { useAsking } from '../mentor/useAsking';
import { useMentor } from '../mentor/useMentor';
import { mentorCard, rowsOf, type CardAct } from './card';
import { MentorBox } from './MentorBox';
import { OpenPanel, type PanelView } from './OpenPanel';
import { Strip, type StripProps } from './Strip';
import { useEveningToast } from './useEveningToast';
import { usePanelActions } from './usePanelActions';
import { usePanelWindow, type Look } from './usePanelWindow';
import s from './panel.module.css';

const OPEN_KEY = 'lt-panel-mode';
/** "pill" is what the strip was called before. */
const wasOpen = (): boolean => {
  try {
    return localStorage.getItem(OPEN_KEY) !== 'pill';
  } catch {
    return true;
  }
};

export function PanelScreen() {
  useEffect(() => void ensureSeeded(), []);
  const v = useVocab();
  const theme = useThemeStore((x) => x.theme);
  const big = useThemeStore((x) => x.big);
  const m = useMentor();
  const { d } = m;
  const { cards, rows } = useDeck(d);
  const card = cards[0];
  const picture = usePictureNow(d);
  const light = useLight();
  const sessions = useFocusSessions();
  const page = useMentorPage();
  const special = useSpecialDays();

  const [open, setOpen] = useState(wasOpen);
  const [view, setView] = useState<PanelView>('now');
  const [hidden, setHidden] = useState(false);
  const small = (to: boolean) => {
    setOpen(!to);
    setView('now');
    try {
      localStorage.setItem(OPEN_KEY, to ? 'pill' : 'expanded');
    } catch {
      /* fine */
    }
  };
  useEffect(() => {
    const offs = [
      onDesktopEvent('panel:capture', () => (setHidden(false), small(false), setView('jot'))),
      onDesktopEvent('panel:pill', () => (setHidden(false), small(true))),
      onDesktopEvent('panel:open', () => (setHidden(false), small(false))),
      onDesktopEvent('panel:shown', () => setHidden(false)),
      onDesktopEvent('panel:hidden', () => setHidden(true)),
      onDesktopEvent<number>('nudges:pause', (min) => pauseNudges(min || RULES.panel.pauseNudgesMin, new Date())),
    ];
    return () => offs.forEach((off) => off());
  }, []);
  useEveningToast(d.now, d.night ?? d.day);

  const act = usePanelActions(m, () => (small(false), setView('jot')));
  const t = d.now.getTime();
  // A longer clock is over when his day says so; the question waits as long as the clock is open.
  const focus = d.focus?.task_id ? d.focus : null;
  const task = focus ? d.tasks.find((x) => x.id === focus.task_id) : null;
  const run = continuousFocusMin(sessions, d.now);
  const breakMin = breakOf(d.settings);
  const long = breakMin > 0 && run >= breakMin ? run : null;

  const asking = useAsking(m, Math.max(pausedUntil() ?? 0, movieNightPause(special, t) ?? 0) || null);
  // Asked here: written down once, so that no other device asks the same.
  const { due, stands, note } = asking;
  const mayAsk = d.settings.asks.laptop && !hidden;
  const roundAsked = useRef('');
  useEffect(() => {
    if (!mayAsk || !due || !stands) return;
    // What makes it a new question: another round, another time he wanted to be brought back, an hour later.
    const of = stands.why === 'round' ? focus?.started_at : stands.why === 'held' ? m.held.find((x) => x.id === stands.id)?.hold_at : note.at;
    const key = `${stands.why} ${stands.id ?? ''} ${of}`;
    if (roundAsked.current === key) return;
    roundAsked.current = key;
    void noteAsk(stands.why, stands.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mayAsk, due, stands?.why, stands?.id, focus?.started_at]);

  const held = m.held[0];
  const shown = mentorCard({
    world: m.world,
    stands: mayAsk ? stands : null,
    titleOf: (id) => d.tasks.find((x) => x.id === id)?.title ?? null,
    clock: focus && task ? { id: task.id, planned: focus.planned_min, long, doing: doingOf(focus.id), enough: task.enough ?? null, quick: focus.planned_min <= MENTOR.quick } : null,
    held: held ? { id: held.id, back: whenBack(held.hold_at!, d.day), line: held.hold_line, today: Date.parse(held.hold_at!) - t < 24 * 60 * 60_000 && whenBack(held.hold_at!, d.day).length <= 5 } : null,
    page,
    closed: d.settings.goodnightDay === d.evening && !focus ? `Tomorrow, ${m.holdTimes.at(-1)!.clock}` : null,
    busy: !!d.running || (card.id !== held?.id && ['done', 'leave', 'live', 'stop'].includes(card.act ?? '')),
  });
  const answer = (a: CardAct) => act.answer(a, (stands && shown?.asks ? stands.id : (focus?.task_id ?? null)) ?? null);

  // After an hour in one go, once for each run. "Keep going" is an answer too.
  const runStart = focus ? focusRunStart(sessions) : null;
  const [kept, setKept] = useState<number | null>(null);
  const talk: StripProps['talk'] =
    long !== null && runStart !== null && kept !== runStart && mayAsk && d.settings.asks.on && !shown?.asks
      ? {
          text: `You have been at it for ${long < 90 ? 'an hour' : `${Math.floor(long / 60)} hours`}. Water, and a stretch?`,
          yes: { label: 'Ten minutes off', run: () => void takeBreak(10) },
          no: { label: 'Keep going', run: () => setKept(runStart) },
        }
      : null;

  const just = useJustNow(!open, v);
  const show: PanelShow = open ? { kind: 'open' } : shown && !(talk && !shown.asks) && !just ? { kind: 'card', rows: rowsOf(shown) } : { kind: 'strip', talk: !!talk };
  const clock = focus ? { startedAt: focus.started_at, planned: focus.planned_min } : null;
  const steps = card.kind === 'task' ? orderedSteps(d.steps, card.id) : [];
  const strip: Omit<StripProps, 'talk' | 'below' | 'onOpen'> = {
    sub: just?.sub ?? card.sub.replace(/^Now, /, ''),
    title: just?.title ?? card.title,
    picture,
    light,
    f: just ? null : card.f,
    act: just?.undo
      ? { label: `${v.moments.undo}: ${just.title ?? just.sub}`, icon: 'undo', quiet: true, run: just.undo }
      : card.act
      ? { label: `${card.act === 'done' && steps.some((x) => !x.done) ? 'Step done' : ACT_LABEL[card.act]}: ${card.title}`, icon: card.act === 'done' || card.act === 'yes' ? 'tick' : card.act === 'start' || card.act === 'live' ? 'play' : card.act === 'leave' ? 'way' : card.act === 'add' ? 'plus' : card.act === 'stop' ? 'stop' : 'chev', run: () => void act.run(card) }
      : null,
  };
  const said = show.kind === 'card' ? shown : null;
  const words = said ? [said.title, said.small, ...said.buttons.map((b) => b.label)] : show.kind === 'strip' && talk ? [talk.text, talk.yes.label, talk.no.label] : [];

  const look: Look = {
    show,
    key: [show.kind, theme, ...words].join('|'),
    node: (above) =>
      show.kind === 'open' ? (
        <OpenPanel m={m} act={act} card={card} then={rows[0]?.title ?? null} picture={picture} view={view} go={setView} run={run} onSmall={() => small(true)}>
          {(shown?.asks || talk) && view !== 'jot' && (
            <div className={s.over}>
              {shown?.asks ? (
                <MentorBox card={shown} clock={clock} onAct={(a) => void answer(a)} inside />
              ) : (
                <MentorBox card={{ asks: true, face: 'talk', title: 'Water, and a stretch?', small: talk!.text.split('. ')[0], buttons: [{ act: 'break', label: 'Ten minutes off' }, { act: 'notToday', label: 'Keep going' }] }} clock={clock} onAct={(a) => (a === 'break' ? talk!.yes.run() : talk!.no.run())} inside />
              )}
            </div>
          )}
        </OpenPanel>
      ) : said ? (
        <div className={s.small}>
          <MentorBox card={said} clock={clock} onAct={(a) => void answer(a)} onOpen={() => small(false)} />
        </div>
      ) : (
        <Strip {...strip} talk={talk} below={!above} onOpen={() => small(false)} />
      ),
  };
  return usePanelWindow(look, big);
}

/** What was just done, with its Undo, for a moment on the strip; the open pop-up has the whole card for it. */
function useJustNow(on: boolean, v: ReturnType<typeof useVocab>): { sub: string; title?: string; undo?: () => void } | null {
  const { toast, scene, dismissScene, dismissToast } = useFeedback();
  const id = scene?.id ?? toast?.id;
  const undo = scene?.undo ?? toast?.undo;
  useEffect(() => {
    if (!on || id === undefined) return;
    const timer = setTimeout(() => (dismissScene(), dismissToast()), undo ? UNDO_MS : TOAST_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, id, dismissScene, dismissToast]);
  if (!on || id === undefined) return null;
  const pts = Number(scene?.vars.pts ?? toast?.pts) || 0;
  const xp = Number(scene?.vars.xp ?? toast?.xp) || 0;
  const task = scene?.kind === 'task_cleared' ? String(scene.vars.task) : undefined;
  const sub = toast?.text && !scene ? toast.text : pts > 0 ? `Done, +${money(v, pts)}` : xp > 0 ? `Done, +${xp} XP` : 'Done';
  return { sub, title: task, undo: undo && (() => (dismissScene(), dismissToast(), void undo())) };
}
