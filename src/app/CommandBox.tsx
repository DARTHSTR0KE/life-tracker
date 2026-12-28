import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import { Icon, type IconName } from '../components/Icon';
import { useHidden } from '../data/onlyMine';
import { useBooks, useGames, useHelps, useSeries, useNotes, usePlans, useSettings, useSpecialDays, useTasks, useTodayKey } from '../data/hooks';
import { kindName } from '../rules/comics';
import { findIn, findScore } from '../rules/find';
import { parsePlan } from '../rules/planKinds';
import { ruleOf } from '../data/settings';
import { shortDate } from './plans/planText';
import { partnerName } from '../rules/partner';
import { titleOn, upcoming } from '../rules/specialDays';
import { fill } from '../theme/vocabulary';
import { useVocab } from '../theme/themeStore';
import { isAndroid } from '../platform/native';
import { FIND } from './settings/pages';
import { switchOnlyMine } from './onlyMine';
import { Btn, cx, TextLink } from '../components/kit';
import { NOTHING } from '../data/outcome';
import type { AddTo } from '../rules/addLine';
import { time12 } from '../rules/clock12';
import { wantedOf } from '../rules/tries';
import { useFeedback } from './feedback';
import { beforeLabel, dueLabel } from './taskLabels';
import { useAddLine } from './useAddLine';
import { fullDay } from './useDay';
import css from './commandBox.module.css';

/** Opens the box from anywhere on the laptop (Ctrl K, N on Tasks, quick-add links). */
export const useCommand = create<{ open: boolean; show: () => void; hide: () => void }>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));

interface Hit {
  id: string;
  icon: IconName;
  title: string;
  /** Also looked at, not shown. */
  also?: string;
  note: string;
  to: string;
  /** Instead of going there. */
  run?: () => void;
}
const WHERE = [['today', 'Later today'], ['week', 'This week'], ['someday', 'Someday']] as const;
const FIRST = 4;
const MOST = 7;

/** The places and settings you can go to by name. */
const places = (partner: string, hidden: boolean): Hit[] =>
  (
    [
      ['today', 'Today', '', '/', 'home'],
      ['clock', 'Plan the day', 'Three small steps', '/plan', 'morning'],
      ['moon', 'Wrap up the day', 'Goodnight', '/goodnight', 'evening sleep'],
      ['tasks', 'Tasks', '', '/tasks', ''],
      ['shelf', 'Shelf', 'Books and games', '/shelf', 'reading playing manga comics'],
      ['cal', 'Plans', 'What’s next', '/us', hidden ? '' : `us ${partner}`],
      ['cal', 'Everything ahead', 'The month, and all plans', '/us/plans', `coming up holiday travel trips calendar${hidden ? '' : ' date day movie night'}`],
      ['gift', 'Birthdays', 'Family and friends', '/us/days', 'special days'],
      ['plus', 'Add a plan', 'A film, a dinner, a trip', '/us/plans/new', hidden ? '' : 'date day movie night'],
      ...(hidden
        ? []
        : ([
            ['us', 'The two of you', 'Every round day', '/us/two', `special days anniversary days together ${partner}`],
            ['note', 'Things about Ar', 'What to remember', '/us/notes', `partner notes about ${partner}`],
            ['idea', 'Ideas for a day out', '', '/us/ideas', 'presents gifts food'],
          ] as const)),
      ['me', 'Me', 'Points, streak and level', '/me', 'your place'],
      ['gift', 'Treats', 'Spend your points', '/me/treats', 'shop rewards freeze'],
      ['star', 'Badges', '', '/me/badges', 'achievements'],
      ['search', 'Little secrets', '', '/me/secrets', 'hidden'],
      ['stack', 'Why things slip', 'The last 12 weeks', '/me/why', 'reasons moved tried talk sunday'],
      ['star', 'Your year', 'And an example of it', '/me/year', 'wrap example poster 2027'],
      ['clock', 'Where the time went', '', '/me/time', 'focus report hours'],
      ['gear', 'Settings', '', '/me/settings', ''],
    ] as const
  )
    .map(([icon, title, note, to, also]): Hit => ({ id: `${to}:${title}`, icon, title, note, to, also }))
    .concat({ id: 'only-mine', icon: 'eye_off', title: 'Only my own things', note: hidden ? 'Bring everything back' : 'For an hour, on this device', to: '', also: 'hide private show the app to someone', run: () => void switchOnlyMine() })
    .concat(FIND.filter((f) => (!f.on || (f.on === 'phone') === isAndroid()) && !(hidden && f.two)).map((f) => ({ id: `${f.to}:${f.title}`, icon: 'gear', title: f.title, note: f.note ?? 'Settings', to: f.to, also: hidden ? f.also.replace(/ ?(date day|movie night|girlfriend wife)/g, '') : f.also })));

/** Add or find anything (Ctrl K): one line that finds things and adds tasks. */
export function CommandBox() {
  const { open, show, hide } = useCommand();
  const { pathname } = useLocation();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (useCommand.getState().open) hide();
        else show();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [show, hide]);
  useEffect(() => hide(), [pathname, hide]);
  return open ? <Finder onClose={hide} /> : null;
}

function Finder({ onClose }: { onClose: () => void }) {
  const v = useVocab();
  const navigate = useNavigate();
  const today = useTodayKey();
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const [tasks, notes, books, games, series, days, plans] = [useTasks(), useNotes(), useBooks(), useGames(), useSeries(), useSpecialDays(), usePlans()];
  const hidden = useHidden();
  const line = useAddLine();
  const helps = useHelps();
  const report = useFeedback((s) => s.report);
  const [text, setText] = useState('');
  const q = line.read(text);
  const [at, setAt] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = text.trim();

  const all = useMemo((): { things: Hit[]; places: Hit[] } => {
    const soon = new Map(upcoming(days, today, partner).map((u) => [u.day.id, u]));
    return {
      things: [
        ...tasks.filter((t) => t.status === 'open').map((t): Hit => ({ id: t.id, icon: 'tasks', title: t.title, note: v.boxes[t.quadrant - 1], to: `/tasks?task=${t.id}` })),
        ...tasks.filter((t) => t.status === 'parked').map((t): Hit => ({ id: t.id, icon: 'tasks', title: t.title, note: v.parked, to: `/tasks?task=${t.id}` })),
        ...notes.map((n): Hit => ({ id: n.id, icon: 'note', title: n.text, note: 'To sort', to: '/tasks' })),
        ...books.map((b): Hit => ({ id: b.id, icon: 'shelf', title: b.title, also: b.author ?? '', note: b.status === 'finished' ? 'Book, finished' : 'Book', to: `/shelf?open=${b.id}` })),
        ...games.map((g): Hit => ({ id: g.id, icon: 'pad', title: g.title, note: g.status === 'finished' ? 'Game, finished' : 'Game', to: `/shelf?open=${g.id}` })),
        ...series.map((s): Hit => ({ id: s.id, icon: 'shelf', title: s.title, also: s.author ?? '', note: s.status === 'finished' ? `${kindName(s.kind)}, finished` : kindName(s.kind), to: `/shelf/comic/${s.id}` })),
        ...days.map((d): Hit => {
          const u = soon.get(d.id);
          const date = u?.date ?? d.date;
          return { id: d.id, icon: d.kind === 'birthday' ? 'cake' : d.kind === 'movie_night' ? 'film' : hidden ? 'cal' : 'us', title: u?.title ?? titleOn(d, d.date ?? today, partner), also: hidden ? '' : d.kind.replace('_', ' '), note: date ? fullDay(date) : 'No date yet', to: `/us/days?open=${d.id}` };
        }),
        ...plans.map((p): Hit => ({ id: p.id, icon: 'pin', title: p.title, also: p.place ?? '', note: fullDay(p.start_date), to: `/us/plan/${p.id}` })),
        ...tasks.filter((t) => t.status === 'done').map((t): Hit => ({ id: t.id, icon: 'tick', title: t.title, note: 'Done', to: `/tasks?task=${t.id}` })),
      ],
      places: places(partner, hidden),
    };
  }, [tasks, notes, books, games, series, days, plans, today, partner, hidden, v]);

  const hits = typed ? [...findIn(typed, all.things, MOST), ...findIn(typed, all.places, FIRST)].slice(0, MOST + 1) : all.places.slice(1, 3);
  // A clear match opens; anything else (a new name, or words with a day or a time) is added.
  const plain = !q.day && !q.time && !q.minutes;
  // A setting's old name counts too ("quiet hours"), once it is more than one word.
  const oldName = typed.includes(' ') && !!hits[0]?.also?.toLowerCase().includes(typed.toLowerCase());
  const sure = typed.length > 1 && plain && !!hits[0] && ((findScore(typed, hits[0].title) ?? 9) < 2 || oldName);
  // "flight to Goa 5 Feb 2:35 pm" is a plan first; "gym at 7" a task first, with the plan below it.
  const plan = typed ? parsePlan(typed, new Date(), partner, ruleOf(settings)) : null;
  const news: ('plan' | 'task')[] = !typed ? [] : !plan ? ['task'] : plan.sure ? ['plan', 'task'] : ['task', 'plan'];
  const adds = news.length;
  const rows = adds + hits.length;
  const on = Math.min(at ?? (sure ? adds : 0), Math.max(0, rows - 1));
  useEffect(() => setAt(null), [typed]);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [on]);

  const more = () => (onClose(), navigate(`/tasks/new?text=${encodeURIComponent(typed)}`));
  const add = async (to: AddTo) => {
    // Something he tries asks for more than one line: the page of a new task has room for it.
    const wants = wantedOf(helps, { minutes: q.minutes, steps: 0, day: q.by ? null : (q.day ?? (to === 'line' || to === 'today' ? today : null)), time: q.time }, today);
    if (to !== 'now' && (wants.step || wants.who || wants.time)) return more();
    const got = await line.add(typed, to);
    if (!got) return;
    onClose();
    report(NOTHING, { text: got.say, undo: got.undo });
  };
  const understood = [q.day && (q.by && q.day > today ? beforeLabel(q.day, today) : dueLabel(q.day, today)), q.time && time12(q.time), q.minutes && `${q.minutes} min`].filter(Boolean).join(', ');
  const pick = (n: 'plan' | 'task') => {
    if (n === 'task') return void add('line');
    onClose();
    navigate(`/us/plans/new?text=${encodeURIComponent(typed)}`);
  };
  const go = (h: Hit) => {
    onClose();
    if (h.run) h.run();
    else navigate(h.to);
  };
  return (
    <div className={css.over} onClick={onClose}>
      <div
        className={cx(css.finder)}
        role="dialog"
        aria-modal="true"
        aria-label="Add or find anything"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (rows) setAt((on + (e.key === 'ArrowDown' ? 1 : rows - 1)) % rows);
          } else if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            if (typed && news.includes('task') && (e.ctrlKey || e.metaKey)) void add('now');
            else if (on < adds) pick(news[on]);
            else if (hits[on - adds]) go(hits[on - adds]);
          }
        }}
      >
        <div className={css.line}>
          <Icon name="plus" size={20} />
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a task or a plan, or find anything"
            aria-label="Add or find anything"
            role="combobox"
            aria-expanded
            aria-controls="lt-found"
            aria-activedescendant={rows ? `lt-found-${on}` : undefined}
            autoComplete="off"
            maxLength={200}
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="lt-found" ref={list} role="listbox" aria-label="Found" className={css.list}>
          {news.map((n, i) => (
            <Fragment key={n}>
              <li id={`lt-found-${i}`} role="option" aria-selected={on === i} className={cx(css.row, on === i && css.on)} onMouseMove={() => setAt(i)} onClick={() => pick(n)}>
                <Icon name={n === 'plan' ? 'cal' : 'plus'} size={20} />
                <span className={css.name}>{n === 'plan' ? [plan!.title, plan!.day && shortDate(plan!.day), plan!.time && time12(plan!.time)].filter(Boolean).join(', ') : q.title ? fill('Add “{x}”', { x: q.title }) : 'Give it a name'}</span>
                <span className={css.note}>{n === 'plan' ? 'New plan' : 'New task'}</span>
              </li>
              {n === 'task' && on === i && (
                <li role="presentation" className={css.chips}>
                  {understood && <p className={css.read}>{understood}</p>}
                  <div className={css.where}>
                    <Btn size="mid" icon="play" onClick={() => void add('now')}>
                      Take it up now
                    </Btn>
                    {!q.day && !q.time && WHERE.map(([to, label]) => (
                      <Btn key={to} line size="mid" onClick={() => void add(to)}>
                        {label}
                      </Btn>
                    ))}
                    <TextLink onClick={more}>More</TextLink>
                  </div>
                  <p className={css.keys}>Enter is {understood && (q.day || q.time) ? 'what the line says' : 'later today'}, Ctrl Enter is now</p>
                </li>
              )}
            </Fragment>
          ))}
          {hits.map((h, i) => (
            <li key={h.id} id={`lt-found-${i + adds}`} role="option" aria-selected={on === i + adds} className={cx(css.row, on === i + adds && css.on)} onMouseMove={() => setAt(i + adds)} onClick={() => go(h)}>
              <Icon name={h.icon} size={20} />
              <span className={css.name}>{h.title}</span>
              <span className={css.note}>{h.note}</span>
            </li>
          ))}
        </ul>
        {!typed && <p className={css.tip}>Try “gym at 7 tomorrow”, “flight to Goa 5 Feb 2:35 pm”, or the name of a book.</p>}
      </div>
    </div>
  );
}
