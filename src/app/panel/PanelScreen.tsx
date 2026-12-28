// The pop-up of the Windows app, always on top (docs/FEATURE-ROUND-4.md § 7): tiny, small or open, and
// under it the mentor's card, its own menu, and what was just done. Also works in a browser at
// #/panel, and #/panel?add with the line to add something.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useJustNow } from '../../components/Toast';
import { ensureSeeded } from '../../data/base';
import { useDayFact } from '../../data/hooks';
import { hidePanel, onDesktopEvent, panelKeyboard, panelNear, panelPrivate, setKeys, startPanelDrag } from '../../platform/desktop';
import { pauseNudges } from '../../platform/nudgeLog';
import { setPopup, setPopupCan, usePopup } from '../../platform/popupPrefs';
import { RULES } from '../../rules/config';
import { at12 } from '../../rules/clock12';
import { COME, type PopupSize } from '../../rules/popup';
import { orderedSteps } from '../../rules/steps';
import { useThemeStore } from '../../theme/themeStore';
import { AskCard } from '../mentor/AskCard';
import { useClockLine } from '../mentor/useClockLine';
import { openTalk, useTalkState } from '../mentor/talk';
import { useMentor } from '../mentor/useMentor';
import { useQuestion } from '../mentor/useQuestion';
import { useDeck } from '../useDeck';
import { usePictureNow } from '../usePictureNow';
import { AddView, Just, Menu, Open, Strip, Tiny, type On } from './views';
import { useEveningToast } from './useEveningToast';
import { usePanelActions } from './usePanelActions';
import { usePanelWindow } from './usePanelWindow';
import s from './panel.module.css';

export function PanelScreen() {
  useEffect(() => void ensureSeeded(), []);
  const theme = useThemeStore((x) => x.theme);
  const big = useThemeStore((x) => x.big);
  const m = useMentor();
  const { d } = m;
  const { cards } = useDeck(d);
  const card = cards[0];
  const picture = usePictureNow(d);
  const prefs = usePopup();
  const { size } = prefs;
  const [view, setView] = useState<'now' | 'menu' | 'add'>(() => (location.hash.endsWith('?add') ? 'add' : 'now'));
  const [hidden, setHidden] = useState(false);
  const act = usePanelActions(m, () => setView('add'));
  const resize = (to: PopupSize) => (setPopup({ size: to }), setView('now'));

  useEffect(() => {
    const offs = [
      onDesktopEvent('panel:capture', () => setView('add')),
      onDesktopEvent('panel:shown', () => setHidden(false)),
      onDesktopEvent('panel:hidden', () => (setHidden(true), setView('now'))),
      onDesktopEvent<number>('nudges:pause', (min) => pauseNudges(min || RULES.panel.pauseNudgesMin, new Date())),
    ];
    // He hid it, and the app was started again since.
    const { till } = usePopup.getState();
    if (till && till > Date.now()) void hidePanel(till);
    return () => offs.forEach((off) => off());
  }, []);
  useEffect(() => void panelPrivate(prefs.private).then((ok) => setPopupCan({ private: ok || !prefs.private })), [prefs.private]);
  useEffect(() => void setKeys(prefs.add, prefs.show).then((taken) => setPopupCan({ taken })), [prefs.add, prefs.show]);
  useEveningToast(d.now, d.night ?? d.day);

  const { card: q, glow } = useQuestion(m, 'panel', { ask: d.settings.asks.laptop, quiet: true, show: !hidden && view !== 'add' });
  const just = useJustNow();
  const task = card.kind === 'task' ? (d.tasks.find((t) => t.id === card.id) ?? null) : null;
  const f = d.focus?.task_id ? d.focus : null;
  const rest = useDayFact(d.day, 'rest');
  const off = !f && rest && Date.parse(rest) > d.now.getTime() ? rest : null;
  const closed = d.settings.goodnightDay === d.evening && !f;
  const steps = task ? orderedSteps(d.steps, task.id) : [];
  const step = steps.find((x) => !x.done);
  const about = f?.task_id ?? task?.id ?? null;
  const line = useClockLine(d);
  const on: On = {
    card,
    task,
    running: task && f?.task_id === task.id ? f : null,
    sub: off ? `Until ${at12(off)}` : closed ? `Tomorrow, ${m.holdTimes.at(-1)!.clock}` : card.sub.replace(/^Now, /, ''),
    title: off ? 'Ten minutes off' : closed ? 'That was the day' : card.title,
    line,
    picture,
    steps: steps.length,
    step: step ? { n: steps.indexOf(step) + 1, title: step.title } : null,
    quiet: !!off || closed,
    glow,
    waits: glow || !!d.waiting,
    call: () => openTalk('call', 'panel', { id: about }),
    drag: startPanelDrag,
  };

  const menu = view === 'menu';
  const under = q ? <AskCard m={m} q={q} where="panel" className={s.paper} /> : menu ? <Menu m={m} onSize={resize} onClose={() => setView('now')} /> : null;
  // With a card under it, it is always the strip: enough to see what it is about.
  const shows = view === 'add' ? 'add' : under ? 'small' : size;
  const node: ReactNode = (
    <Stage glow={glow} calm={shows === 'open' || shows === 'add' || !!under || glow || !!just || !prefs.fade}>
      {shows === 'add' && <AddView picture={picture} onBack={() => setView('now')} onSmall={() => resize('small')} />}
      {shows === 'tiny' && <Tiny on={on} onOpen={() => resize('small')} />}
      {shows === 'small' && <Strip on={on} act={act} menu={menu} onOpen={() => resize('open')} onMenu={() => setView(menu ? 'now' : 'menu')} />}
      {shows === 'open' && <Open on={on} m={m} act={act} onSmall={() => resize('small')} onMenu={() => setView('menu')} />}
      {under}
      {just && <Just just={just} />}
    </Stage>
  );
  // Everything its size depends on. The steps and rows of a card count, the minutes don't.
  const talk = useTalkState();
  const own = [talk.skip.length, talk.first, talk.way];
  const rows = shows === 'open' ? [d.waiting?.taskId, d.tasks.map((t) => `${t.id}${t.status}${t.plan_time}${t.plan_day}`).join()] : [];
  const key = [shows, q?.key, menu, theme, on.title, !!on.running, card.act, step?.id, steps.length, just?.id, ...own, ...rows].join('|');
  return usePanelWindow({ small: shows === 'tiny' || shows === 'small', key, node }, big);
}

/** Everything the pop-up shows. See-through after a while without the mouse, and there at once when it comes near. */
function Stage({ calm, glow, children }: { /** Not now. */ calm: boolean; glow: boolean; children: ReactNode }) {
  const [faded, setFaded] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    setFaded(false);
    if (calm) return;
    last.current = Date.now();
    const id = setInterval(async () => {
      if (await panelNear()) last.current = Date.now();
      setFaded(Date.now() - last.current >= COME.fade);
    }, 400);
    return () => clearInterval(id);
  }, [calm]);
  return (
    <main
      className={s.all}
      aria-label="Pop-up"
      data-faded={faded || undefined}
      data-glow={glow || undefined}
      onPointerMove={() => ((last.current = Date.now()), faded && setFaded(false))}
      onPointerDownCapture={(e) => e.target instanceof HTMLInputElement && void panelKeyboard(true)}
      onBlur={(e) => e.target instanceof HTMLInputElement && !(e.relatedTarget instanceof HTMLInputElement) && void panelKeyboard(false)}
    >
      {children}
    </main>
  );
}
