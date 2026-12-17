import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Timer } from 'lucide-react';
import { Card } from '../components/Card';
import { CharacterStrip } from '../components/CharacterStrip';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenHeader } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import { ThemeSwitchButton } from '../components/ThemeToggle';
import ui from '../components/ui.module.css';
import { useBalances, useHabitDay, useInventory, useLevel, useRewards, useSettings, useStreakInfo, useTodayKey } from '../data/hooks';
import { updateToday, type HabitPatch } from '../data/habitsRepo';
import { habitCompletion } from '../rules/habits';
import { RULES } from '../rules/config';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import s from './screens.module.css';

// Formats the app day (which rolls over at 04:00), not the calendar date.
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short' });
const nf = (n: number) => n.toLocaleString('en-IN');

export function TodayScreen() {
  const v = useVocab();
  const theme = useThemeStore((st) => st.theme);
  const day = useTodayKey();
  const settings = useSettings();
  const row = useHabitDay(day);
  const { pts } = useBalances();
  const level = useLevel();
  const inv = useInventory();
  const { streak, doneCount } = useStreakInfo(day);
  const report = useFeedback((st) => st.report);
  const [prompt, setPrompt] = useState<'steps' | 'pages' | null>(null);

  const state = row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
  const done = habitCompletion(state, settings.targets);
  const lvl = theme === 'firstlight' ? String(level.level).padStart(3, '0') : String(level.level);

  /** Apply a change with an Undo that restores the previous values (a reversing ledger row). */
  const change = async (patch: HabitPatch) => {
    const prev = Object.fromEntries(Object.keys(patch).map((k) => [k, state[k as keyof HabitPatch]])) as HabitPatch;
    const out = await updateToday(patch);
    report(out, { undo: () => updateToday(prev).then(() => undefined), vars: { streak } });
  };

  return (
    <>
      <ScreenHeader
        eyebrow={dateFmt.format(new Date(`${day}T12:00:00Z`))}
        title={v.titles.today}
        aside={
          <>
            <Link to="/achievements" className={s.badge} aria-label={`${v.level} ${lvl}, open ${v.titles.achievements}`}>
              {v.level} {lvl}
            </Link>
            <ThemeSwitchButton />
          </>
        }
      >
        <div className={s.stats}>
          <div className={s.stat}>
            <span className={s.statValue}>{streak}</span>
            <span className={s.statLabel}>{v.stat.streak} · days</span>
          </div>
          <div className={s.stat}>
            <span className={s.statValue}>{nf(pts)}</span>
            <span className={s.statLabel}>{v.stat.points}</span>
          </div>
          <div className={s.stat}>
            <span className={s.statValue}>{inv?.freezes_held ?? 0}</span>
            <span className={s.statLabel}>{v.stat.freezes} · held</span>
          </div>
        </div>
        <div className={s.xp}>
          <div className={s.xpLabel}>
            <span>
              XP {nf(level.into)} / {nf(level.needed)}
            </span>
            <span>
              {v.level} {level.level + 1} next
            </span>
          </div>
          <ProgressBar value={level.into} max={level.needed} label="XP to next level" />
        </div>
      </ScreenHeader>

      <CharacterStrip />

      <Card label={`${v.habits} · ${doneCount} of 4`} highlight>
        <p className={s.rule}>{v.ruleLine}</p>
        <ol className={s.habits}>
          <HabitRow index={1} title={fill(v.habitNames.walk, { n: nf(settings.targets.steps) })} done={done.walk} reward={RULES.habits.walk.xp}>
            <p className={ui.faint}>
              {nf(state.steps)} / {nf(settings.targets.steps)} · entered by hand
            </p>
            <ProgressBar value={state.steps} max={settings.targets.steps} label="Steps" />
            <div className={s.habitActions}>
              <button type="button" className={ui.chip} onClick={() => setPrompt('steps')}>
                Enter steps
              </button>
            </div>
          </HabitRow>
          <HabitRow index={2} title={v.habitNames.pushups} done={done.pushups} reward={RULES.habits.pushups.xp}>
            <TickButton done={done.pushups} onTick={(val) => change({ pushups_done: val })} />
          </HabitRow>
          <HabitRow index={3} title={v.habitNames.plank} done={done.plank} reward={RULES.habits.plank.xp}>
            <div className={s.habitActions}>
              <TickButton done={done.plank} onTick={(val) => change({ plank_done: val })} />
              {!done.plank && <PlankTimer onDone={() => change({ plank_done: true })} />}
            </div>
          </HabitRow>
          <HabitRow index={4} title={fill(v.habitNames.read, { n: settings.targets.pages })} done={done.read} reward={RULES.habits.read.xp}>
            <p className={ui.faint}>
              {state.pages_read} / {settings.targets.pages}+ pages · extra pages +{RULES.extraPage.xp} XP each
            </p>
            <div className={s.habitActions}>
              <button type="button" className={ui.chip} onClick={() => change({ pages_read: state.pages_read + 1 })}>
                +1
              </button>
              <button type="button" className={ui.chip} onClick={() => change({ pages_read: state.pages_read + 5 })}>
                +5
              </button>
              <button type="button" className={ui.chip} onClick={() => setPrompt('pages')}>
                Set
              </button>
            </div>
          </HabitRow>
        </ol>
      </Card>

      <div className={s.twoUp}>
        <Link to="/books" className={s.mini}>
          <span className={s.miniLabel}>{v.nav.books}</span>
          <span className={ui.faint}>Add your current read soon</span>
        </Link>
        <Link to="/games" className={s.mini}>
          <span className={s.miniLabel}>{v.nav.games}</span>
          <span className={ui.faint}>Add what you’re playing soon</span>
        </Link>
      </div>

      <ShopTeaser balance={pts} />

      <NumberSheet
        open={prompt !== null}
        title={prompt === 'steps' ? 'Steps today' : 'Pages read today'}
        initial={prompt === 'steps' ? state.steps : state.pages_read}
        onClose={() => setPrompt(null)}
        onSave={(n) => change(prompt === 'steps' ? { steps: n } : { pages_read: n })}
      />
    </>
  );
}

function HabitRow({ index, title, done, reward, children }: { index: number; title: string; done: boolean; reward: number; children: React.ReactNode }) {
  return (
    <li className={done ? `${s.habit} ${s.habitDone}` : s.habit}>
      <span className={s.habitIndex}>{String(index).padStart(2, '0')}</span>
      <div className={s.habitBody}>
        <div className={ui.between}>
          <span className={s.habitTitle}>{title}</span>
          <span className={s.habitReward}>{done ? <Check size={18} aria-label="done" /> : `+${reward} XP`}</span>
        </div>
        {children}
      </div>
    </li>
  );
}

/** Tick when not done; when done, the same button undoes (allowed until rollover). */
function TickButton({ done, onTick }: { done: boolean; onTick: (value: boolean) => void }) {
  const v = useVocab();
  return done ? (
    <button type="button" className={`${ui.btn} ${ui.success}`} onClick={() => onTick(false)} aria-label={`${v.doneState}. Tap to undo`}>
      <Check size={16} aria-hidden /> {v.doneState} · Undo
    </button>
  ) : (
    <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => onTick(true)}>
      {v.done}
    </button>
  );
}

function PlankTimer({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null) return;
    if (left <= 0) {
      setLeft(null);
      onDone();
      return;
    }
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left, onDone]);
  return left === null ? (
    <button type="button" className={ui.chip} onClick={() => setLeft(60)}>
      <Timer size={16} aria-hidden /> 60 s
    </button>
  ) : (
    <button type="button" className={`${ui.chip} ${ui.chipOn}`} onClick={() => setLeft(null)} aria-label="Stop plank timer">
      {left} s · stop
    </button>
  );
}

function ShopTeaser({ balance }: { balance: number }) {
  const v = useVocab();
  const rewards = useRewards();
  if (!rewards.length) return null;
  return (
    <Card label={v.titles.shop}>
      {rewards.slice(0, 3).map((r) => (
        <Link key={r.id} to="/shop" className={ui.listRow} style={{ textDecoration: 'none' }}>
          <span>{r.name}</span>
          <span className={ui.faint}>
            {nf(r.cost)} {v.points} · {balance >= r.cost ? 'ready' : `${nf(r.cost - balance)} to go`}
          </span>
        </Link>
      ))}
    </Card>
  );
}

export function NumberSheet({
  open,
  title,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  title: string;
  initial: number;
  onClose: () => void;
  onSave: (n: number) => void;
}) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setText(String(initial || ''));
  }, [open, initial]);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(text.replace(/[^\d]/g, ''));
          if (Number.isFinite(n)) onSave(n);
          onClose();
        }}
      >
        <input className={ui.input} inputMode="numeric" autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label={title} />
        <button type="submit" className={`${ui.btn} ${ui.primary} ${ui.block}`}>
          Save
        </button>
      </form>
    </Sheet>
  );
}
