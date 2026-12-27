// Every card the pop-up can show, each in a window of the size that is measured for it, as in the
// Windows app. Only for e2e/pop-up.spec.ts: #vice, #vice/night.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { mentorCard, rowsOf, type CardInput } from '../src/app/panel/card';
import { MentorBox } from '../src/app/panel/MentorBox';
import { Strip, type StripProps } from '../src/app/panel/Strip';
import { measured } from '../src/app/panel/usePanelWindow';
import s from '../src/app/panel/panel.module.css';
import { panelBox, type PanelBox, type PanelShow } from '../src/rules/panel';
import { applyTheme, useThemeStore } from '../src/theme/themeStore';
import type { ThemeId } from '../src/theme/vocabulary';
import '../src/theme/fonts.css';
import '../src/theme/tokens.css';
import '../src/theme/base.css';

const [world, how] = location.hash.slice(1).split('/') as [ThemeId, string | undefined];
useThemeStore.setState({ theme: world });
applyTheme(world);

const TITLE = { short: 'Site copy', long: 'Annual report for the housing society, second draft with the new numbers' };
const nothing = () => undefined;
const clock = { startedAt: new Date(Date.now() - 12 * 60_000).toISOString(), planned: 45 };
const cards = (['short', 'long'] as const).flatMap((id) => {
  const base: CardInput = { world: 'vice', stands: null, titleOf: (x) => TITLE[x as 'short'], clock: null, held: null, page: null, closed: null, busy: false };
  const on = { id, planned: 45, long: null, doing: null, enough: null, quick: false };
  const held = { id, back: '17:10', line: id === 'long' ? 'the numbers on page 12, third table from the top, just before the total' : null, today: true };
  const all: Record<string, Partial<CardInput>> = {
    round: { clock: on, stands: { why: 'round', id } },
    hour: { clock: { ...on, long: 95 }, stands: { why: 'round', id } },
    held: { held, stands: { why: 'held', id } },
    quiet: { stands: { why: 'quiet', id: null } },
    plan: { page: { what: 'plan' } },
    came: { page: { what: 'came', id } },
    enough: { clock: { ...on, enough: 'send' } },
    quick: { clock: { ...on, doing: 'Just getting back in', quick: true } },
    holding: { held },
    closed: { closed: 'Tomorrow, 11:00' },
  };
  return Object.entries(all).map(([name, i]) => ({ name: `${name} ${id}`, card: mentorCard({ ...base, ...i })! }));
});
const strip = (title: string, more: Partial<StripProps> = {}): StripProps => ({ sub: '18 min left', title, picture: 'work', light: how === 'night' ? 'night' : 'day', f: 0.6, act: { label: 'Done', icon: 'tick', run: nothing }, onOpen: nothing, talk: null, below: false, ...more });
const talk = { text: 'You have been at it for an hour. Water, and a stretch?', yes: { label: 'Ten minutes off', run: nothing }, no: { label: 'Keep going', run: nothing } };

/** Laid out out of sight, measured, and then in a window of exactly that size. */
function Win({ name, show, children }: { name: string; show: PanelShow; children: ReactNode }) {
  const probe = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<PanelBox | null>(null);
  useLayoutEffect(() => void document.fonts.ready.then(() => setBox(measured(probe.current, panelBox(show)))), [show]);
  return (
    <div data-win={name} data-height={box?.height} data-above={box?.above} style={{ position: 'relative', overflow: 'hidden', width: 390, height: box?.height ?? 0, margin: '0 0 12px', background: '#dfe3e6' }}>
      <div ref={probe} className={box ? undefined : s.probe}>
        {children}
      </div>
    </div>
  );
}
const STRIP: PanelShow = { kind: 'strip', talk: false };
const TALK: PanelShow = { kind: 'strip', talk: true };
/** Sentences of the app on the strip: they are never cut. */
const SAID: [string, string][] = [
  ['All done for today', 'Free afternoon'],
  ['Nothing planned yet', 'One small thing is enough'],
  ['Nothing buzzes till you stop', 'A film'],
  ['Playing, 2 hr 25, till 21:45', 'Out for a walk'],
  ['11,400 steps to go', 'Afternoon walk'],
  ['The film is paused', 'Plan your day'],
];
const all = [
  { name: 'strip', show: STRIP, node: <Strip {...strip(TITLE.short)} /> },
  { name: 'strip long', show: STRIP, node: <Strip {...strip(TITLE.long)} /> },
  { name: 'strip undo', show: STRIP, node: <Strip {...strip(TITLE.short, { f: null, sub: 'Done, +140 pts', act: { label: 'Undo', icon: 'undo', quiet: true, run: nothing } })} /> },
  ...SAID.map(([sub, title]) => ({ name: `strip says ${sub}`, show: STRIP, node: <Strip {...strip(title, { sub })} /> })),
  { name: 'strip talk', show: TALK, node: <Strip {...strip(TITLE.short, { talk })} /> },
  { name: 'strip talk below', show: TALK, node: <Strip {...strip(TITLE.short, { talk, below: true })} /> },
  ...cards.map(({ name, card }) => ({
    name,
    show: { kind: 'card', rows: rowsOf(card) } as PanelShow,
    node: (
      <div className={s.small}>
        <MentorBox card={card} clock={clock} onAct={nothing} onOpen={nothing} />
      </div>
    ),
  })),
];
createRoot(document.getElementById('root')!).render(
  <div className={s.stage} style={{ margin: 0 }}>
    {all.map((x) => (
      <Win key={x.name} name={x.name} show={x.show}>
        {x.node}
      </Win>
    ))}
  </div>,
);
