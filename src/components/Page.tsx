// The two kinds of page. A list page: its title at the top, cards over the picture. A card page: one
// picture, one card at the lower edge, an arrow to go back. Both work on the laptop too.
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import { usePicture } from '../scenes/backdrop';
import { worldArt, type PictureName } from '../scenes/pictures';
import { useRoom } from '../scenes/room';
import type { StonesOut } from '../scenes/Stones';
import { useThemeStore } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { cx, Heading, IconBtn } from './kit';
import { PageHead, WideHead } from './PageHead';
import ui from './ui.module.css';
import css from './Page.module.css';

type Back = string | (() => void);

interface ListPageProps {
  title: ReactNode;
  sub?: ReactNode;
  back?: Back;
  /** His points at the top right (the four places). */
  points?: boolean;
  right?: ReactNode;
  /** Laptop: a quiet choice below the line. */
  under?: ReactNode;
  picture: PictureName;
  /** Lists and settings: only a soft colour behind the cards, which start right under the title. */
  blur?: boolean;
  /** Phone: the first card begins higher, because there is a lot in it. */
  high?: boolean;
  /** Laptop: how wide each card is next to the others, as in grid-template-columns. */
  cols?: string;
  /** One card fills the laptop's floor; the page itself never scrolls there. */
  children: ReactNode;
}

/** The room the cards take as drawn: to the lower edge, phone and laptop. */
const CARDS = { phone: 488, laptop: 372 };
/** Phone: with a card that begins above this (per cent of the width) the picture moves up a little,
 *  so that it doesn't cover the faces. */
const FACES = 77;
/** The stones lie lower than a face, and there is only sky above him: that picture may move up more. */
const STONES = { from: 110, up: 92 };

export function ListPage({ title, sub, back, points, right, under, picture, blur, high, cols, children }: ListPageProps) {
  const wide = useWide();
  const below = useRef<HTMLDivElement>(null);
  const room = useRoom(below, wide ? CARDS.laptop : CARDS.phone);
  // On the phone the picture stays where it is: moved up, the faces would touch the title.
  usePicture(picture, { blur, cards: blur || !wide ? undefined : room });
  if (wide)
    return (
      <div className={css.wide}>
        <WideHead title={title} sub={sub} back={back} under={under} />
        {blur ? <div className={css.wideTop} /> : <div className={css.wideRoom} />}
        <div ref={below} className={blur ? css.wideStack : css.floor} style={cols ? { gridTemplateColumns: cols, maxWidth: 'none', alignItems: blur ? 'start' : undefined } : undefined}>
          {children}
        </div>
      </div>
    );
  return (
    <div className={css.page}>
      <PageHead title={title} sub={sub} back={back} right={right} points={points} />
      {!blur && <div className={cx(css.room, high && css.high)} />}
      <div ref={below} className={cx(css.stack, blur && css.under)}>
        {children}
      </div>
    </div>
  );
}

/** One glass card on a list page. `title` is said to screen readers; `head` shows it. */
export function Card({ label, title, note, className, children }: { label?: string; title?: ReactNode; note?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cx(ui.glass, css.block, className)} aria-label={label ?? (typeof title === 'string' ? title : undefined)}>
      {title && (
        <div className={css.blockHead}>
          <Heading>{title}</Heading>
          {note && <span className={css.note}>{note}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

/** How many card pages are open. What is under them is hidden, so only the picture shows (Page.module.css). */
const useOpen = create<{ n: number }>()(() => ({ n: 0 }));
/** A card page fills the window now. */
export const useCardOpen = (): boolean => useOpen((s) => s.n > 0);
useOpen.subscribe(({ n }) => document.documentElement.toggleAttribute('data-card', n > 0));

interface CardPageProps {
  picture: PictureName;
  blur?: boolean;
  back?: Back;
  /** The one thing it says, in the big letters of the world. */
  say?: ReactNode;
  sub?: ReactNode;
  /** For screen readers, when nothing is said. */
  label?: string;
  /** Nothing else can be opened meanwhile: the laptop's menu goes too (the first day). */
  alone?: boolean;
  /** Next to the time: how far a row of questions is. */
  top?: ReactNode;
  /** Next to the arrow back. */
  tools?: ReactNode;
  /** The mentor's face with what he says, at the top; the card is a list then, which scrolls by itself. */
  talk?: { mood: 'talk' | 'calm'; say: string };
  /** The stones of the week, on the road behind it. */
  stones?: StonesOut;
  /** Under the card. */
  foot?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** The mentor's head and shoulders, with a bubble next to it. */
function Talk({ mood, say }: { mood: 'talk' | 'calm'; say: string }) {
  const theme = useThemeStore((s) => s.theme);
  return (
    <div className={css.talk}>
      <img className={css.face} src={worldArt('mentor', theme, `-${mood}`)} alt="" />
      <div className={cx(ui.glass, ui.solid, css.bubble)}>
        <p>{say}</p>
      </div>
    </div>
  );
}

/** Fills the window over whatever opened it, or is a screen of its own. */
export function CardPage({ picture, blur, back, say, sub, label, alone, top, tools, talk, stones, foot, children, className }: CardPageProps) {
  const navigate = useNavigate();
  const card = useRef<HTMLDivElement>(null);
  const room = useRoom(card, 300);
  const wide = useWide();
  usePicture(picture, { blur, cards: wide ? undefined : room, from: FACES, aside: true, ...(stones && { stones, ...STONES }) });
  useEffect(() => {
    useOpen.setState((s) => ({ n: s.n + 1 }));
    return () => useOpen.setState((s) => ({ n: s.n - 1 }));
  }, []);
  useEffect(() => {
    if (!alone) return;
    document.documentElement.toggleAttribute('data-alone', true);
    return () => void document.documentElement.toggleAttribute('data-alone', false);
  }, [alone]);
  const go = typeof back === 'string' ? () => navigate(back) : back;
  const latest = useRef(go);
  latest.current = go;
  useEffect(() => {
    // The top sheet closes first: it listens later and stops nothing, so ask whether one is open.
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]:not([data-card-page])') && latest.current?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const name = label ?? talk?.say ?? (typeof say === 'string' ? say : undefined);
  return createPortal(
    <div className={css.over} role="dialog" aria-modal="true" aria-label={name} data-card-page>
      <div className={css.top}>
        {top}
        <span className={css.arrow}>
          {tools}
          {go && <IconBtn icon="back" label="Back" onClick={go} />}
        </span>
      </div>
      {talk && <Talk {...talk} />}
      <div className={cx(css.cardRoom, talk && css.noRoom)} />
      <div ref={card} className={cx(css.low, talk && css.lowList)}>
        <section className={cx(ui.glass, ui.solid, talk ? css.list : css.card, className)}>
          {say && (
            <Heading as="h1" size="say">
              {say}
            </Heading>
          )}
          {sub && <p className={css.sub}>{sub}</p>}
          {children}
        </section>
        {foot && <div className={css.foot}>{foot}</div>}
      </div>
    </div>,
    document.body,
  );
}
