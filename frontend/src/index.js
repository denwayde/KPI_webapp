import React from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';
import App from './App';

// Импортируем регистрацию сервис-воркера
import * as serviceWorkerRegistration from './serviceWorkerRegistration';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// ВАЖНО: Заменяем reportWebVitals() на register()
// serviceWorkerRegistration.register();
// serviceWorkerRegistration.unregister();
window.addEventListener('load', () => {
  if ('serviceWorker' in navigator) {
    const swUrl = `${process.env.PUBLIC_URL}/sw.js`;
    navigator.serviceWorker.register(swUrl)
      .then((registration) => {
        console.log('✅ SW зарегистрирован:', registration.scope);
      })
      .catch((error) => {
        console.error('❌ SW не зарегистрирован:', error);
      });
  }
}); 