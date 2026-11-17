import React, { useState, useEffect } from 'react';
import { LuDownload, LuX, LuShare, LuCirclePlus } from 'react-icons/lu';

const COUNT_KEY = 'pwa_install_shown';
const MAX_SHOWS = 2;
// Глобальная переменная для хранения события
window.deferredPrompt = null;
function InstallPromptPostLogin() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showManual, setShowManual] = useState(false);

//   // 1. Ловим событие установки от браузера
//   useEffect(() => {
//     const handler = (e) => {
//       e.preventDefault();
//       setDeferredPrompt(e); // Сохраняем событие, чтобы вызвать его позже
//     };
//     window.addEventListener('beforeinstallprompt', handler);
//     return () => window.removeEventListener('beforeinstallprompt', handler);
//   }, []);
useEffect(() => {
  console.log('🔍 InstallPrompt: компонент смонтирован');
  
  const handler = (e) => {
  console.log('✅ beforeinstallprompt пойман!', e);
  e.preventDefault();
  window.deferredPrompt = e; // Сохраняем глобально
  setDeferredPrompt(e);
};
  
  window.addEventListener('beforeinstallprompt', handler);
  
  // Проверяем, было ли событие уже до монтирования
  if (window.deferredPrompt) {
    console.log('📦 Событие уже было сохранено ранее');
    setDeferredPrompt(window.deferredPrompt);
  }
  
  return () => {
    console.log('🔍 InstallPrompt: компонент размонтирован');
    window.removeEventListener('beforeinstallprompt', handler);
  };
}, []);

  // 2. Показываем панель ПОСЛЕ авторизации, если условия соблюдены
  useEffect(() => {
    const isInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    const shownCount = parseInt(localStorage.getItem(COUNT_KEY) || '0', 10);

    if (!isInstalled && deferredPrompt && shownCount < MAX_SHOWS) {
      setShowPrompt(true);
      localStorage.setItem(COUNT_KEY, String(shownCount + 1));
    } else if (!isInstalled && !deferredPrompt && shownCount < MAX_SHOWS) {
      // Для iOS Safari события нет, но мы все равно покажем инструкцию 2 раза
      setShowManual(true);
      localStorage.setItem(COUNT_KEY, String(shownCount + 1));
    }
  }, [deferredPrompt]);

  // 3. РЕАЛЬНЫЙ вызов установки
  const handleInstall = async () => {
    if (!deferredPrompt) return;
    
    // Эта команда открывает нативное окно браузера "Добавить на главный экран"
    deferredPrompt.prompt(); 
    
    // Ждем выбора пользователя
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setShowPrompt(false);
      setDeferredPrompt(null);
    } else {
      // Если пользователь нажал "Отмена" в системном окне, покажем ручную инструкцию
      setShowManual(true);
    }
  };

  const handleClose = () => {
    localStorage.setItem(COUNT_KEY, '99'); // Больше не показывать
    setShowPrompt(false);
    setShowManual(false);
  };

  if (!showPrompt && !showManual) return null;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <>
      <div className="install-backdrop" onClick={handleClose} />
      <div className="notif-panel install-panel-fixed">
        <div className="notif-head">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <LuDownload /> УСТАНОВКА ПРИЛОЖЕНИЯ
          </span>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}>
            <LuX size={20} />
          </button>
        </div>

        <div className="notif-list" style={{ padding: '16px' }}>
          {!showManual ? (
            <>
              <div className="notif-item" style={{ background: 'rgba(37,99,235,0.08)', marginBottom: '16px' }}>
                <div className="notif-msg"><strong>Добавить KPI System на главный экран</strong></div>
                <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '6px' }}>
                  Приложение будет работать быстрее, в полноэкранном режиме и без адресной строки.
                </div>
              </div>
              <button className="btn-gradient w-100" onClick={handleInstall}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', fontSize: '0.95rem' }}>
                <LuDownload /> ДОБАВИТЬ НА ЭКРАН
              </button>
            </>
          ) : (
            <>
              <div className="notif-item" style={{ background: 'rgba(234,179,8,0.12)', marginBottom: '16px' }}>
                <div className="notif-msg"><strong>{isIOS ? 'Инструкция для iPhone:' : 'Как установить вручную:'}</strong></div>
                <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '8px', lineHeight: 1.6 }}>
                  {isIOS ? (
                    <>
                      1. Нажмите кнопку <LuShare style={{ display: 'inline', verticalAlign: 'middle' }} /> <b>Поделиться</b> внизу Safari.<br/>
                      2. Пролистайте вниз и выберите <LuCirclePlus style={{ display: 'inline', verticalAlign: 'middle' }} /> <b>«На экран «Домой»»</b>.
                    </>
                  ) : (
                    <>
                      Нажмите на иконку <b>⊕ (Установить)</b> в правой части адресной строки браузера, либо откройте меню браузера (три точки) → <b>Установить как приложение</b>.
                    </>
                  )}
                </div>
              </div>
              <button className="btn-outline-gradient w-100" onClick={handleClose} style={{ padding: '14px' }}>
                ПОНЯТНО, ЗАКРЫТЬ
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default InstallPromptPostLogin;