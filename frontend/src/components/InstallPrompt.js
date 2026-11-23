import React, { useState, useEffect } from 'react';
import { LuDownload, LuX } from 'react-icons/lu';

const COUNT_KEY = 'install_prompt_count';
const DISMISSED_KEY = 'install_prompt_dismissed';
const MAX_SHOWS = 10;

function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIOS, setIsIOS] = useState(false);


  useEffect(() => {

    console.log('🔍 InstallPrompt смонтирован'); // ← ДОБАВЬ ЭТУ СТРОКУ
  
    // Определяем iOS
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    setIsIOS(ios);

    // Проверяем, установлен ли уже как PWA
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isStandalone) return; // Уже установлен — не показываем

    // Проверяем счётчик
    const shown = parseInt(localStorage.getItem(COUNT_KEY) || '0', 10);
    const dismissed = localStorage.getItem(DISMISSED_KEY) === '1';
    if (dismissed || shown >= MAX_SHOWS) return;

    // Ловим событие установки (Chrome/Edge/Android)
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
      localStorage.setItem(COUNT_KEY, String(shown + 1));
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Для iOS показываем сразу (там нет события beforeinstallprompt)
    if (ios && shown < MAX_SHOWS) {
      setVisible(true);
      localStorage.setItem(COUNT_KEY, String(shown + 1));
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      // iOS или десктоп без события — просто закрываем
      handleClose();
      return;
    }

    // Вызываем нативное окно установки браузера
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      // Пользователь нажал "Установить" в системном окне
      localStorage.setItem(DISMISSED_KEY, '1');
      setVisible(false);
      setDeferredPrompt(null);
    } else {
      // Пользователь отменил в системном окне
      handleClose();
    }
  };

  const handleClose = () => {
    localStorage.setItem(DISMISSED_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <>
      <div className="notif-backdrop" onClick={handleClose} />
      <div className="notif-panel install-prompt-panel">
        <div className="notif-head">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <LuDownload /> УСТАНОВКА
          </span>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', display: 'flex' }}>
            <LuX size={20} />
          </button>
        </div>

        <div className="notif-list" style={{ padding: '16px' }}>
          <div className="notif-item" style={{ background: 'rgba(37,99,235,0.08)', marginBottom: '16px' }}>
            <div className="notif-msg">
              <strong>Добавить KPI System на главный экран</strong>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '6px' }}>
              {isIOS 
                ? 'Приложение будет работать быстрее и в полноэкранном режиме.'
                : 'Установите приложение для быстрого доступа и офлайн-работы.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
            <button 
              className="btn-outline-gradient" 
              onClick={handleClose}
              style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1.5px solid var(--blue)', color: 'var(--blue)', fontWeight: 700, cursor: 'pointer', background: 'transparent' }}
            >
              ОТМЕНИТЬ
            </button>
            <button 
              className="btn-gradient" 
              onClick={handleInstall}
              style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', background: 'linear-gradient(135deg, var(--blue), var(--violet))' }}
            >
              ДОБАВИТЬ
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default InstallPrompt;