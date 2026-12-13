import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import {ScreenOrientation} from '@capacitor/screen-orientation';
import App from './App.tsx';
import './index.css';

if (Capacitor.isNativePlatform()) {
  ScreenOrientation.lock({orientation: 'landscape'}).catch(() => {
    // AndroidManifest sensorLandscape handles initial launch orientation
  });
}

createRoot(document.getElementById('root')!).render(<App />);
