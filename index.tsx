import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initTVBoxMode } from './utils/tvBoxDetector';

try {
  initTVBoxMode();
} catch (_) {
  // Não bloquear boot se detecção TV falhar
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
// TV Box/APK: desabilitar StrictMode para evitar render duplo e páginas antigas
const isTV = typeof window !== 'undefined' && typeof (window as any).Capacitor !== 'undefined';
root.render(
  isTV ? <App /> : (
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
);
