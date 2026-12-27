// Which pictures a build carries. The phone gets the phone's, Windows the laptop's, the web preview
// all of them. `ART=phone|windows` says which; without it, everything.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
/** The pop-up shows him at work, on a break and with the mentor: those films it needs too. */
const POPUP = /\/(work|call|plan|rest|chai|mentor|game|read|home|eat)\.webm$/;
/** The yearly wrap plays the phone's films in one light each: its own, and the days for two. */
export const WRAP = /\/(day\/(wr_open|wr_slabs|wr_map|wr_hero|walk|date|movie|apart|ferry_2|flight_2|train_2|bus_2|car_2|comic_2|wedding_2)|night\/(steps|pushups|sleep|dinner|bike_2|cinema_2|show_2))\.webm$/;
export const CARRIES: Record<string, (f: string) => boolean> = {
  phone: (f) => /^(phone|ui|wrap|round)\//.test(f),
  windows: (f) => /^(laptop|ui|wrap|round)\//.test(f) || (f.startsWith('phone/') && (f.endsWith('.webp') || POPUP.test(f) || WRAP.test(f))),
};

/** Copies them to dist/art after a build. While developing, Vite serves the folder itself. */
export function artFiles(device = process.env.ART): Plugin {
  let out = 'dist';
  return {
    name: 'art-files',
    apply: 'build',
    configResolved(c) {
      out = c.build.outDir;
    },
    closeBundle() {
      if (!existsSync('art')) return;
      const wanted = CARRIES[device ?? ''] ?? ((f: string) => /^(phone|laptop|ui|wrap|round)\//.test(f));
      let bytes = 0;
      for (const path of files('art')) {
        const f = relative('art', path).replaceAll('\\', '/');
        if (!wanted(f)) continue;
        const to = join(out, 'art', f);
        mkdirSync(join(to, '..'), { recursive: true });
        cpSync(path, to);
        bytes += statSync(path).size;
      }
      console.log(`art for ${device ?? 'the web'}: ${(bytes / 1e6).toFixed(1)} MB`);
    },
  };
}
