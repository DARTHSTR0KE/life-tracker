import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_ASSETS, ALL_ICONS, DEFAULT_ICON } from './appIcon';
import hashes from './appIconArt.json';

const RES = 'android/app/src/main/res';
const res = (id: string) => `appicon_${id.replace(/-/g, '_')}`;
const hash = (file: string) => createHash('sha256').update(readFileSync(file, 'utf8')).digest('hex').slice(0, 16);

describe('app icon pictures (npm run icons:art)', () => {
  it('match the SVGs in design/app-icons/svg', () => {
    const h = hashes as Record<string, string>;
    for (const id of ALL_ICONS) expect(h[id], `${id}: run npm run icons:art`).toBe(hash(`design/app-icons/svg/${id}.svg`));
    expect(h.monochrome).toBe(hash('design/app-icons/svg/monochrome.svg'));
  });

  it('exist for the web, Windows and Android, each with the monochrome layer', () => {
    for (const id of ALL_ASSETS) {
      expect(existsSync(`public/app-icons/${id}.png`), id).toBe(true);
      expect(existsSync(`${RES}/drawable-nodpi/${res(id)}.png`), id).toBe(true);
      expect(readFileSync(`${RES}/mipmap-anydpi-v26/${res(id)}.xml`, 'utf8')).toContain('<monochrome android:drawable="@drawable/appicon_mono_fg" />');
    }
    expect(existsSync(`${RES}/drawable-nodpi/appicon_mono.png`)).toBe(true);
  });

  it('have one launcher alias each in the manifest, only the default one enabled', () => {
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    const aliases = [...manifest.matchAll(/<activity-alias[\s\S]*?android:icon="@mipmap\/(appicon_\w+)"[\s\S]*?android:enabled="(true|false)"/g)];
    expect(aliases.map((m) => m[1]).sort()).toEqual(ALL_ASSETS.map(res).sort());
    expect(aliases.filter((m) => m[2] === 'true').map((m) => m[1])).toEqual([res(DEFAULT_ICON)]);
    // The real activity is no longer a launcher entry by itself.
    const main = manifest.slice(manifest.indexOf('android:name=".MainActivity"'), manifest.indexOf('</activity>'));
    expect(main).not.toContain('android.intent.category.LAUNCHER');
  });
});
