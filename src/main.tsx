import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import {ScreenOrientation} from '@capacitor/screen-orientation';
import {StatusBar} from '@capacitor/status-bar';
import App from './App.tsx';
import './index.css';

const applyNativeFullscreen = () => {
  if (!Capacitor.isNativePlatform()) return;
  ScreenOrientation.lock({orientation: 'landscape'}).catch(() => {
    // AndroidManifest sensorLandscape handles initial launch orientation
  });
  StatusBar.setOverlaysWebView({overlay: true}).catch(() => {});
  StatusBar.hide().catch(() => {});
};

if (Capacitor.isNativePlatform()) {
  applyNativeFullscreen();
  document.addEventListener('resume', applyNativeFullscreen);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      applyNativeFullscreen();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
