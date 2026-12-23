// When scenes may move. They stop when the app is hidden, after 30 seconds without a touch, and
// when the battery is being saved. (Reduce motion never starts them: see base.css.)
export const SETTLE_MS = 30_000;

interface BatteryLike extends EventTarget {
  charging: boolean;
  level: number;
}
/** Below this, off the charger, phones switch battery saver on: the web can't ask directly. */
const LOW = 0.15;

let saving = false;
/** Android tells us when battery saver is really on (NativeBridge). */
export function setBatterySaver(on: boolean): void {
  saving = on;
  update();
}
let last = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function update(): void {
  const idle = Date.now() - last >= SETTLE_MS;
  const still = document.hidden || saving || idle;
  document.documentElement.toggleAttribute('data-still', still);
  clearTimeout(timer);
  if (!still) timer = setTimeout(update, SETTLE_MS - (Date.now() - last) + 50);
}
const touched = () => {
  const was = document.documentElement.hasAttribute('data-still');
  last = Date.now();
  if (was || timer === undefined) update();
};

/** Starts watching. Returns a function that stops. */
export function watchStillness(): () => void {
  const opts = { passive: true, capture: true } as const;
  const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'focus'] as const;
  last = Date.now();
  events.forEach((e) => window.addEventListener(e, touched, opts));
  const shown = () => {
    if (!document.hidden) last = Date.now();
    update();
  };
  document.addEventListener('visibilitychange', shown);
  update();
  const getBattery = (navigator as { getBattery?: () => Promise<BatteryLike> }).getBattery;
  void getBattery?.call(navigator).then(
    (b) => {
      const check = () => setBatterySaver(!b.charging && b.level <= LOW);
      check();
      b.addEventListener('levelchange', check);
      b.addEventListener('chargingchange', check);
    },
    () => {},
  );
  return () => {
    clearTimeout(timer);
    timer = undefined;
    events.forEach((e) => window.removeEventListener(e, touched, opts));
    document.removeEventListener('visibilitychange', shown);
  };
}
