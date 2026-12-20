import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Android app (Phase 4). The web build in dist/ is copied into android/ by `npx cap sync android`;
 * the APK itself is built by GitHub Actions (.github/workflows/android.yml).
 */
const config: CapacitorConfig = {
  appId: 'com.lifetracker.app',
  appName: 'Life Tracker',
  webDir: 'dist',
  android: {
    // Plain https://localhost origin inside the app (IndexedDB lives there).
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      iconColor: '#E9639B',
    },
  },
};

export default config;
