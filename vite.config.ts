/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { artFiles } from './scripts/art-files.ts';

// Relative base so the same build works on Vercel, inside Tauri and inside Capacitor.
/** Which build this is, for Settings > About: the short commit, or "local". */
const build = (process.env.GITHUB_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7);

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build) },
  plugins: [react(), artFiles()],
  // Two pages: the app, and the Windows app's floating panel window (panel.html → #/panel).
  build: {
    rollupOptions: {
      input: { main: 'index.html', panel: 'panel.html' },
    },
  },
  // Tauri's dev server expects a fixed port (src-tauri/tauri.conf.json devUrl).
  server: { port: 5173, strictPort: false },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Theme files are read raw for the widget palette (src/theme/widgetPalette.ts).
    css: { include: [/src\/theme\/.*\.css/] },
  },
});
