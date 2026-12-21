import { useState } from 'react';
import { ChevronRight, Pencil, Plus, Settings, Trophy } from 'lucide-react';
import { List, ListRow, RowIcon } from '../components/ListRow';
import { LockHero } from '../components/LockHero';
import { SectionTitle } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Reward } from '../data/db';
import { useBalances, useInventory, useLastRedemption, useNow, useRewards, useSettings, useStreakInfo, useTodayKey } from '../data/hooks';
import { buyPowerUp, claimReward, NotEnoughPointsError, removeReward, saveReward } from '../data/shopRepo';
import { RULES } from '../rules/config';
import { nextReward, treatBudget, type PowerUp } from '../rules/shop';
import { useVocab, money, moneyShort } from '../theme/themeStore';
import s from './screens.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

export function ShopScreen() {
  const v = useVocab();
  const { pts, weekPts } = useBalances();
  const settings = useSettings();
  const rewards = useRewards();
  const inv = useInventory();
  const day = useTodayKey();
  const { repairable } = useStreakInfo(day);
  const last = useLastRedemption();
  const now = useNow();
  const [confirm, setConfirm] = useState<Reward | null>(null);
  const [editing, setEditing] = useState<Partial<Reward> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const next = nextReward(pts, rewards);
  const doubleActive = inv?.double_xp_until && Date.parse(inv.double_xp_until) > now.getTime();

  const buy = async (p: PowerUp) => {
    setMsg(null);
    try {
      await buyPowerUp(p);
    } catch (e) {
      setMsg(e instanceof NotEnoughPointsError ? `Not enough ${v.pointsLong} yet.` : 'Not available right now.');
    }
  };

  const powerUps: { id: PowerUp; name: string; desc: string; enabled: boolean; note?: string }[] = [
    {
      id: 'freeze',
      name: v.freeze,
      desc: 'Covers one missed day automatically',
      enabled: !!inv && inv.freezes_held < inv.freeze_slots && pts >= RULES.shop.freeze,
      note: `${inv?.freezes_held ?? 0} of ${inv?.freeze_slots ?? 2} held`,
    },
    {
      id: 'repair',
      name: v.repair,
      desc: 'Brings back a broken streak within 24 h',
      enabled: !!repairable && pts >= RULES.shop.repair,
      note: repairable ? 'Available now' : 'Nothing to repair',
    },
    {
      id: 'doubleXp',
      name: 'Double-XP hour',
      desc: 'For when you need a push to start',
      enabled: pts >= RULES.shop.doubleXp,
      note: doubleActive ? `Active until ${timeFmt.format(new Date(inv!.double_xp_until!))}` : undefined,
    },
  ];

  return (
    <>
      <LockHero compact>
        <h1 className={s.heroEyebrow}>{v.titles.shop}</h1>
        <span className={s.heroValue}>
          {v.pointsAmount.startsWith('{n}') ? (
            <>
              {nf(pts)} <small>{v.pointsAmount.slice(3).trim()}</small>
            </>
          ) : (
            money(v, pts)
          )}
        </span>
        <span className={s.heroSub}>
          +{moneyShort(v, weekPts)} this week · ≈ ₹{nf(treatBudget(pts, settings.treatFactor))} treat budget
        </span>
      </LockHero>

      <section className={s.section}>
        <SectionTitle title={v.rewardsTitle} note={v.shopEyebrow} />
        <List label={v.rewardsTitle}>
          {rewards.map((r) => (
            <ListRow
              key={r.id}
              title={r.name}
              sub={pts >= r.cost ? `${money(v, r.cost)} · ready` : `${money(v, r.cost)} · ${nf(r.cost - pts)} to go`}
              progress={pts >= r.cost ? undefined : pts / r.cost}
              onClick={() => setEditing(r)}
              label={`Edit ${r.name}`}
              trailing={
                <button type="button" className={`${ui.btn} ${ui.primary}`} disabled={pts < r.cost} onClick={() => setConfirm(r)}>
                  {v.claim}
                </button>
              }
            />
          ))}
        </List>
        {next && (
          <p className={s.note}>
            Next: {next.name} · {nf(pts)} / {nf(next.cost)}
          </p>
        )}
        <button type="button" className={s.addRow} onClick={() => setEditing({ name: '', cost: 500 })}>
          <Plus size={18} aria-hidden /> Add your own reward
        </button>
        <p className={`${ui.faint} ${s.hint}`}>
          <Pencil size={12} aria-hidden /> Tap a reward to edit it.
        </p>
      </section>

      <section className={s.section}>
        <SectionTitle title={v.powerUps} />
        <List label={v.powerUps}>
          {powerUps.map((p) => (
            <ListRow
              key={p.id}
              title={<span className={s.capFirst}>{p.name}</span>}
              sub={`${p.desc}${p.note ? ` · ${p.note}` : ''}`}
              trailing={
                <button type="button" className={ui.btn} disabled={!p.enabled} onClick={() => buy(p.id)} aria-label={`Buy ${p.name} for ${RULES.shop[p.id]}`}>
                  {nf(RULES.shop[p.id])}
                </button>
              }
            />
          ))}
        </List>
        {msg && <p className={ui.error}>{msg}</p>}
      </section>

      {last && <p className={s.footer}>Last claimed: {last.name} · {dateFmt.format(new Date(last.claimed_at))}</p>}

      <section className={s.section}>
        <List>
          <ListRow
            to="/achievements"
            leading={<RowIcon tone="warm"><Trophy size={18} aria-hidden /></RowIcon>}
            title={v.titles.achievements}
            trailing={<ChevronRight size={20} strokeWidth={1.6} aria-hidden className={s.chev} />}
          />
          <ListRow
            to="/settings"
            leading={<RowIcon tone="muted"><Settings size={18} aria-hidden /></RowIcon>}
            title={v.titles.settings}
            trailing={<ChevronRight size={20} strokeWidth={1.6} aria-hidden className={s.chev} />}
          />
        </List>
      </section>

      <Sheet open={!!confirm} title={`${v.claim}: ${confirm?.name ?? ''}`} onClose={() => setConfirm(null)}>
        <p className={ui.muted}>
          This spends {money(v, confirm?.cost ?? 0)}. You place the order or buy it yourself — the app just logs it. Enjoy it.
        </p>
        <button
          type="button"
          className={`${ui.btn} ${ui.primary} ${ui.block}`}
          onClick={async () => {
            if (confirm) await claimReward(confirm.id);
            setConfirm(null);
          }}
        >
          {v.claim} · {money(v, confirm?.cost ?? 0)}
        </button>
      </Sheet>

      <RewardEditor reward={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function RewardEditor({ reward, onClose }: { reward: Partial<Reward> | null; onClose: () => void }) {
  const v = useVocab();
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [key, setKey] = useState<unknown>(null);
  if (reward !== key) {
    setKey(reward);
    setName(reward?.name ?? '');
    setCost(String(reward?.cost ?? ''));
  }
  return (
    <Sheet open={!!reward} title={reward?.id ? 'Edit reward' : 'Your own reward'} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={async (e) => {
          e.preventDefault();
          await saveReward({ id: reward?.id, name, cost: Number(cost) || 0 });
          onClose();
        }}
      >
        <label className={ui.label} htmlFor="reward-name">
          Name
        </label>
        <input id="reward-name" className={ui.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cinema night" />
        <label className={ui.label} htmlFor="reward-cost">
          Cost ({v.points})
        </label>
        <input id="reward-cost" className={ui.input} inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d]/g, ''))} />
        <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!name.trim() || !Number(cost)}>
          Save
        </button>
        {reward?.id && (
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => removeReward(reward.id!).then(onClose)}>
            Remove
          </button>
        )}
      </form>
    </Sheet>
  );
}
