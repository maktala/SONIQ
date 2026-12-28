import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.soniq.music',
  appName: 'SONIQ',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
