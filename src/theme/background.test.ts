import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// In First Light, Skyline and Frontier `--bg` is a see-through glow; only Vice's is solid. A
// full-screen surface must paint `--bg-solid` under it (as base.css does), or the screen behind
// shows through (the Phase 7 onboarding bug).
function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? cssFiles(p) : p.endsWith('.css') ? [p] : [];
  });
}

describe('theme backgrounds', () => {
  it('every background that uses --bg also paints --bg-solid', () => {
    const bad: string[] = [];
    for (const f of cssFiles('src')) {
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/background(-image)?:\s*var\(--bg\)\s*;/.test(line)) bad.push(`${f}:${i + 1}`);
        });
    }
    expect(bad).toEqual([]);
  });
});
