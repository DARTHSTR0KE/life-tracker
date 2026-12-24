import { useState } from 'react';
import type { IconName } from '../../components/Icon';
import { Btn, cx } from '../../components/kit';
import { Card, ListPage } from '../../components/Page';
import { End, GoRow, Row } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { Reward } from '../../data/db';
import { useInventory, useLastRedemption, useNow, useSettings } from '../../data/hooks';
import { buyPowerUp, claimReward, NotEnoughPointsError, removeReward, saveReward } from '../../data/shopRepo';
import { RULES } from '../../rules/config';
import { treatBudget, type PowerUp } from '../../rules/shop';
import { useVocab } from '../../theme/themeStore';
import { useMe } from './useMe';
import css from './me.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long' });

const ICONS: [RegExp, IconName][] = [
  [/ice.?cream|gelato|kulfi|dessert|sweet/i, 'ice'],
  [/concert|ticket|show\b|gig/i, 'ticket'],
  [/movie|film|cinema|series|episode/i, 'film'],
  [/game|gaming|console/i, 'pad'],
  [/book|comic/i, 'book'],
  [/sunday|sleep|lie.?in|nap|slow/i, 'bed'],
  [/takeaway|dinner|lunch|food|pizza|biryani|burger|order|restaurant/i, 'food'],
  [/coffee|tea\b/i, 'drop'],
  [/trip|flight|holiday/i, 'plane'],
];
export const treatIcon = (name: string): IconName => ICONS.find(([r]) => r.test(name))?.[1] ?? 'gift';

/** Treats: his own list, then what helps a streak. */
export function TreatsScreen() {
  const v = useVocab();
  const me = useMe();
  const { pts } = me;
  const { treatFactor } = useSettings();
  const inv = useInventory();
  const last = useLastRedemption();
  const now = useNow();
  const [confirm, setConfirm] = useState<Reward | null>(null);
  const [editing, setEditing] = useState<Partial<Reward> | null>(null);
  const [got, setGot] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const doubleActive = inv?.double_xp_until && Date.parse(inv.double_xp_until) > now.getTime();

  const buy = async (p: PowerUp) => {
    setMsg(null);
    try {
      await buyPowerUp(p);
    } catch (e) {
      setMsg(e instanceof NotEnoughPointsError ? 'Not enough points yet.' : 'Not available right now.');
    }
  };
  const powerUps: { id: PowerUp; icon: IconName; name: string; desc: string; enabled: boolean }[] = [
    { id: 'freeze', icon: 'snow', name: v.freeze, desc: `Covers a missed day by itself. You have ${inv?.freezes_held ?? 0} of ${inv?.freeze_slots ?? 2}`, enabled: !!inv && inv.freezes_held < inv.freeze_slots },
    { id: 'repair', icon: 'wrench', name: v.repair, desc: me.repairable ? 'Brings your row of days back, until tonight' : 'Brings a broken row back within a day', enabled: !!me.repairable },
    { id: 'doubleXp', icon: 'bolt', name: 'Double-XP hour', desc: doubleActive ? `On until ${timeFmt.format(new Date(inv!.double_xp_until!))}` : 'For when you need a push to start', enabled: true },
  ];

  return (
    <ListPage title="Treats" sub={`${nf(pts)} points to spend`} back="/me" picture="eat">
      <Card label="Your treats">
        {me.treats.map((r) => (
          <div key={r.id} className={css.treat}>
            <button type="button" className={css.treatName} onClick={() => setEditing(r)} aria-label={`${r.name}, ${nf(r.cost)} points. Change it`}>
              <Row icon={treatIcon(r.name)} title={r.name} small={`${nf(r.cost)} points`} />
            </button>
            {pts >= r.cost || got === r.id ? (
              <Btn line size="mid" disabled={got === r.id} onClick={() => setConfirm(r)} aria-label={`Get ${r.name}`}>
                {got === r.id ? 'Yours' : 'Get it'}
              </Btn>
            ) : (
              <End>{nf(r.cost - pts)} to go</End>
            )}
          </div>
        ))}
        <div className={css.add}>
          <GoRow plain icon="plus" title="Add your own treat" onClick={() => setEditing({ name: '', cost: 500 })} />
        </div>
      </Card>
      <Card title="For a hard day">
        {powerUps.map((p) => (
          <div key={p.id} className={css.treat}>
            <span className={css.treatName}>
              <Row icon={p.icon} title={<span className={css.first}>{p.name}</span>} small={p.desc} />
            </span>
            <Btn line size="mid" disabled={!p.enabled || pts < RULES.shop[p.id]} onClick={() => void buy(p.id)} aria-label={`Buy ${p.name} for ${RULES.shop[p.id]} points`}>
              {nf(RULES.shop[p.id])}
            </Btn>
          </div>
        ))}
        {msg && (
          <p className={css.quiet} role="status">
            {msg}
          </p>
        )}
        <p className={css.quiet}>
          {nf(me.weekPts)} points this week, about ₹{nf(treatBudget(pts, treatFactor))} of treats.
          {last && ` Last one: ${last.name}, ${dateFmt.format(new Date(last.claimed_at))}.`}
        </p>
      </Card>

      <Sheet open={!!confirm} title={confirm?.name ?? ''} onClose={() => setConfirm(null)}>
        <p className={ui.muted}>This spends {nf(confirm?.cost ?? 0)} points. You order or buy it yourself, the app only writes it down. Enjoy it.</p>
        <Btn
          block
          size="lg"
          onClick={async () => {
            if (!confirm) return;
            await claimReward(confirm.id);
            setGot(confirm.id);
            setConfirm(null);
          }}
        >
          Get it for {nf(confirm?.cost ?? 0)}
        </Btn>
      </Sheet>
      <RewardEditor reward={editing} onClose={() => setEditing(null)} />
    </ListPage>
  );
}

function RewardEditor({ reward, onClose }: { reward: Partial<Reward> | null; onClose: () => void }) {
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [key, setKey] = useState<unknown>(null);
  if (reward !== key) {
    setKey(reward);
    setName(reward?.name ?? '');
    setCost(String(reward?.cost ?? ''));
  }
  return (
    <Sheet open={!!reward} title={reward?.id ? 'Change this treat' : 'Your own treat'} onClose={onClose}>
      <form
        className={ui.stack}
        onSubmit={async (e) => {
          e.preventDefault();
          await saveReward({ id: reward?.id, name, cost: Number(cost) || 0 });
          onClose();
        }}
      >
        <label className={ui.label} htmlFor="reward-name">
          What is it?
        </label>
        <input id="reward-name" className={ui.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Cinema night" />
        <label className={ui.label} htmlFor="reward-cost">
          How many points?
        </label>
        <input id="reward-cost" className={ui.input} inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d]/g, ''))} />
        <Btn type="submit" block size="lg" disabled={!name.trim() || !Number(cost)}>
          Save
        </Btn>
        {reward?.id && (
          <button type="button" className={cx(ui.btn, ui.block)} onClick={() => removeReward(reward.id!).then(onClose)}>
            Remove
          </button>
        )}
      </form>
    </Sheet>
  );
}
