import React, { useState, useEffect } from 'react';

const SHOWN_KEY = 'aths_shown_count';
const DISMISSED_KEY = 'aths_dismissed';

function AddToHomeScreen() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);

      const shown = parseInt(localStorage.getItem(SHOWN_KEY) || '0', 10);
      const dismissed = localStorage.getItem(DISMISSED_KEY) === '1';
      const installed = window.matchMedia('(display-mode: standalone)').matches;

      // Показываем только первые 2 раза и если не установлено
      if (shown < 2 && !dismissed && !installed) {
        setVisible(true);
        localStorage.setItem(SHOWN_KEY, String(shown + 1));
      }
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleAdd = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      localStorage.setItem(DISMISSED_KEY, '1');
    }
    setDeferredPrompt(null);
    setVisible(false);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="aths-overlay">
      <div className="aths-sheet">
        <div className="aths-handle"></div>
        <div className="aths-icon">📲</div>
        <h3 className="aths-title">Добавить на главный экран</h3>
        <p className="aths-text">
          Установите KPI System как приложение — оно откроется в полноэкранном режиме
          и будет работать быстрее.
        </p>
        <div className="aths-buttons">
          <button className="aths-btn aths-btn-primary" onClick={handleAdd}>
            Добавить
          </button>
          <button className="aths-btn aths-btn-ghost" onClick={handleDismiss}>
            Отметить
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddToHomeScreen;