import type { CapacitorConfig } from '@capacitor/cli';

const appId = process.env['CAP_APP_ID'] || 'fr.livrasante.client';
const appName = process.env['CAP_APP_NAME'] || 'LivraSanté';

const config: CapacitorConfig = {
  appId,
  appName,
  webDir: '../../dist/apps/mobile/browser',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#ffffff',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
  android: {
    allowMixedContent: false,
    buildOptions: {
      releaseType: 'APK',
    },
  },
  ios: {
    scheme: 'LivraSante',
  },
};

export default config;
