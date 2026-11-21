import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register VitePWA service worker for offline shell, audio, and snapshot caching
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError() {
      // App continues smoothly without SW in restricted sandbox frames
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
