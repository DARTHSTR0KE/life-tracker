/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the same build works on Vercel, inside Tauri and inside Capacitor.
export default defineConfig({
  base: './',
  plugins: [react()],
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
