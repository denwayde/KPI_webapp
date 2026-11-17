import React, { useState, useEffect } from 'react';
import { LuSmartphone, LuX, LuDownload, LuShare, LuCirclePlus } from 'react-icons/lu';

const COUNT_KEY = 'install_prompt_count';
const DISMISS_KEY = 'install_prompt_dismissed';
const MAX_SHOWS = 2;

function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showManualHint, setShowManualHint] = useState(false);

  useEffect(() => {
    // Ловим событие, если браузер его даёт (Chrome/Edge)
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Проверяем условия показа при монтировании
    const alreadyInstalled =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true; // iOS
    const shown = parseInt(localStorage.getItem(COUNT_KEY) || '0', 10);
    const dismissed = localStorage.getItem(DISMISS_KEY) === '1';

    if (!alreadyInstalled && !dismissed && shown < MAX_SHOWS) {
      setVisible(true);
      localStorage.setItem(COUNT_KEY, String(shown + 1));
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleAdd = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        localStorage.setItem(DISMISS_KEY, '1');
        setVisible(false);
        setDeferredPrompt(null);
      } else {
        setShowManualHint(true);
      }
    } else {
      // iOS Safari или десктоп без события — показываем инструкцию
      setShowManualHint(true);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <>
      <div className="install-backdrop" onClick={handleDismiss} />
      <div className="install-banner notif-panel">
        <div className="notif-head">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <LuSmartphone /> УСТАНОВКА
          </span>
          <button onClick={handleDismiss} aria-label="Закрыть" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', display: 'flex' }}>
            <LuX />
          </button>
        </div>

        <div className="notif-list">
          {!showManualHint ? (
            <>
              <div className="notif-item" style={{ background: 'rgba(37,99,235,0.08)' }}>
                <div className="notif-msg">
                  <strong>Добавить сайт на главный экран</strong>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '6px' }}>
                  Приложение откроется в полноэкранном режиме и будет работать быстрее.
                </div>
              </div>
              <button className="btn-gradient w-100 mt-3" onClick={handleAdd}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px' }}>
                <LuDownload /> ДОБАВИТЬ
              </button>
            </>
          ) : (
            <>
              <div className="notif-item" style={{ background: 'rgba(234,179,8,0.12)' }}>
                <div className="notif-msg">
                  <strong>{isIOS ? 'Как установить на iPhone:' : 'Как установить вручную:'}</strong>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '6px', lineHeight: 1.5 }}>
                  {isIOS ? (
                    <>
                      1. Нажмите <LuShare style={{ display: 'inline', verticalAlign: 'middle' }} /> <b>Поделиться</b> в Safari<br />
                      2. Выберите <LuCirclePlus style={{ display: 'inline', verticalAlign: 'middle' }} /> <b>«На экран «Домой»»</b>
                    </>
                  ) : (
                    <>
                      Нажмите иконку <b>⊕</b> (Установить) в адресной строке справа,
                      либо меню браузера → <b>Установить как приложение</b>.
                    </>
                  )}
                </div>
              </div>
              <button className="btn-outline-gradient w-100 mt-3" onClick={handleDismiss}
                      style={{ padding: '12px' }}>
                ПОНЯТНО
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default InstallPrompt;