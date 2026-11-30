import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      registrations.forEach((reg) => reg.unregister().catch(() => {}));
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')).render(<App />);
