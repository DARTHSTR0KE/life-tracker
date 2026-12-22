import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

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
