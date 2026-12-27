import { expect, it, vi } from 'vitest';

const said = vi.hoisted(() => [] as string[]);
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'android' },
  SystemBars: { setStyle: async (o: { style: string }) => void said.push(o.style) },
  SystemBarsStyle: { Dark: 'DARK', Light: 'LIGHT' },
}));
import { barsOn, barsOver } from './systemBars';

it('the icons at the top follow the picture, not the phone', () => {
  barsOn('day');
  barsOn('night');
  barsOver('day');
  barsOn('night'); // the sun goes down behind the wrap
  barsOver(null);
  // "LIGHT" means dark icons on something light.
  expect(said).toEqual(['LIGHT', 'DARK', 'LIGHT', 'LIGHT', 'DARK']);
});
