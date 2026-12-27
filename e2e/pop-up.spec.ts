import { expect, test } from '@playwright/test';

// Every card of the pop-up in a window of the size that is measured for it (e2e/pop-up.tsx): nothing is
// cut off, and every button can be hit. In all three worlds, by night, and with "Bigger words".
for (const theme of ['vice', 'skyline', 'firstlight'])
  for (const how of ['day', 'night', 'bigger words'])
    test(`pop-up: every card fits, ${theme}, ${how}`, async ({ browser, baseURL }) => {
      // "Bigger words" zooms the window (platform/desktop.ts BIGGER), which is the same as a finer screen.
      const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: how === 'bigger words' ? 1.15 : 1, reducedMotion: 'reduce' });
      await page.goto(`${baseURL}/e2e/pop-up.html#${theme}/${how}`);
      await page.waitForFunction(() => {
        const wins = [...document.querySelectorAll('[data-win]')];
        return wins.length > 20 && wins.every((w) => w.hasAttribute('data-height')) && [...document.images].every((i) => i.complete);
      });
      const wrong = await page.evaluate(() => {
        const out: string[] = [];
        for (const w of document.querySelectorAll<HTMLElement>('[data-win]')) {
          const name = w.dataset.win!;
          const box = w.getBoundingClientRect();
          for (const el of w.querySelectorAll<HTMLElement>('section, button, img, svg, p, b, small, [data-strip]')) {
            const r = el.getBoundingClientRect();
            if (r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5 || r.left < box.left - 0.5 || r.right > box.right + 0.5) out.push(`${name}: <${el.tagName.toLowerCase()}> ${el.textContent!.slice(0, 20)} sticks out`);
          }
          for (const b of w.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.height < 44 || r.width < 44) out.push(`${name}: "${b.textContent || b.getAttribute('aria-label')}" is ${r.width.toFixed(0)} × ${r.height.toFixed(0)}`);
            // Words that need more room than their button has. (The mentor's head leans out of its row.)
            if (!b.querySelector('img') && (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1)) out.push(`${name}: "${b.textContent}" is cut off`);
          }
          // What the app says is never cut, not even in the strip; a long title of his has two lines.
          if (!name.endsWith('long')) for (const t of w.querySelectorAll('[data-strip] button > span')) if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 9) out.push(`${name}: "${t.textContent}" is cut off`);
          // Room for the shadow, and no more than that.
          const last = Math.max(...[...w.querySelectorAll('section, [data-strip]')].map((e) => e.getBoundingClientRect().bottom));
          if (box.bottom - last < 14 || box.bottom - last > 18) out.push(`${name}: ${(box.bottom - last).toFixed(0)} px under it`);
        }
        return out;
      });
      expect(wrong).toEqual([]);
      const above = (name: string) => page.locator(`[data-win="${name}"]`).getAttribute('data-above');
      expect(Number(await above('strip'))).toBe(0);
      expect(Number(await above('strip talk'))).toBeGreaterThan(100);
      if (process.env.SHOW) await page.screenshot({ path: `test-results/pop-up-${theme}-${how.replace(' ', '-')}.png`, fullPage: true });
      await page.close();
    });
