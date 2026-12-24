import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// A busy computer may take longer than the usual second to show a screen.
configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// Screens are tested at phone size; a test that wants the laptop layout sets its own matchMedia.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }),
});

// jsdom has no layout, so nothing can scroll.
Element.prototype.scrollIntoView = () => {};

// Any date, any time of day: `TEST_NOW=2026-12-24T00:30 npm test` runs everything as if it were then
// (Indian time), with the clock going on from there. A test that sets its own clock keeps it.
const wanted = typeof process === 'undefined' ? undefined : process.env.TEST_NOW;
if (wanted) {
  const Real = Date;
  const off = Real.parse(`${wanted}:00+05:30`) - Real.now();
  globalThis.Date = class extends Real {
    constructor(...a: unknown[]) {
      super(...((a.length ? a : [Real.now() + off]) as [number]));
    }
    static now = () => Real.now() + off;
  } as DateConstructor;
}
