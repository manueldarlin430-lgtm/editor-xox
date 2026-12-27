import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => reg.update().catch(() => undefined))
      .catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(<App />);
