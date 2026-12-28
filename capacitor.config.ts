import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.kannadacalendar.app',
  appName: 'ಕನ್ನಡ ಪಂಚಾಂಗ',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#c82333',
      overlaysWebView: false,
    },
  },
};

export default config;
