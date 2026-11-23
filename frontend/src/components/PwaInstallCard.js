import React, { useState, useEffect } from 'react';
import { LuX, LuSmartphone, LuInfo } from 'react-icons/lu';

const COUNT_KEY = 'pwa_shown';
const DISMISSED_KEY = 'pwa_dismissed';
const MAX_SHOWS = 2;

function isMobile() {
  return window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function getBrowser() {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) return 'ios';
  if (/OPR|Opera/.test(ua)) return isMobile() ? 'opera-mobile' : 'opera-desktop';
  if (/Chrome/.test(ua)) return 'chrome';
  return 'other';
}

function PwaInstallCard() {
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstruction, setShowInstruction] = useState(false);
  const [browser, setBrowser] = useState('chrome');

  useEffect(() => {
    const b = getBrowser();
    setBrowser(b);

    // Opera desktop — панель не показываем вообще
    if (b === 'opera-desktop') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone;
    if (isStandalone) return;

    const shown = parseInt(localStorage.getItem(COUNT_KEY) || '0', 10);
    const dismissed = localStorage.getItem(DISMISSED_KEY) === '1';
    if (dismissed || shown >= MAX_SHOWS) return;

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);

    setVisible(true);
    localStorage.setItem(COUNT_KEY, String(shown + 1));

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleClose = () => {
    localStorage.setItem(DISMISSED_KEY, '1');
    setVisible(false);
    setShowInstruction(false);
  };

  const handleInstall = async () => {
    // Chrome/Edge: есть событие — открываем нативное окно
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        localStorage.setItem(DISMISSED_KEY, '1');
        setVisible(false);
      }
      setDeferredPrompt(null);
      return;
    }

    // Opera mobile, iOS, other: показываем инструкцию
    setShowInstruction(true);
  };

  if (!visible) return null;

  const instructions = {
    'opera-mobile': 'Меню (⋮) → Добавить в... → Главный экран',
    ios: 'Нажмите «Поделиться» в Safari → «На экран Домой»',
    chrome: 'Нажмите иконку ⊕ в адресной строке, либо Меню (⋮) → «Установить приложение»',
    other: 'Ищите иконку ⊕ в адресной строке или пункт «Установить» в меню браузера',
  };

  const instructionText = instructions[browser] || instructions.other;

  return (
    <div className="glass-card glass-card-blue pwa-install-card mb-4">
      <button className="pwa-close-btn" onClick={handleClose} aria-label="Закрыть">
        <LuX size={20} />
      </button>

      <div className="pwa-card-header">
        <div className="pwa-icon-wrap">
          <LuSmartphone size={28} />
        </div>
        <h6
          style={{
            fontWeight: 800,
            margin: 0,
            textTransform: 'uppercase',
            fontSize: '0.9rem',
          }}
        >
          Добавьте KPI System на главный экран
        </h6>
      </div>

      <p
        style={{
          fontSize: '0.85rem',
          color: 'var(--muted)',
          margin: '12px 0 16px 0',
          lineHeight: 1.5,
        }}
      >
        Для удобства вы можете установить наш сайт как приложение. Это позволит
        запускать его одним касанием в полноэкранном режиме.
      </p>

      {!showInstruction && (
        <button
          className="btn-gradient"
          onClick={handleInstall}
          style={{
            padding: '12px 20px',
            fontSize: '0.85rem',
          }}
        >
          {deferredPrompt ? 'УСТАНОВИТЬ' : 'КАК УСТАНОВИТЬ'}
        </button>
      )}

      {showInstruction && (
        <div className="pwa-instruction">
          <LuInfo size={20} style={{ color: 'var(--blue)', flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--ink)', lineHeight: 1.5, fontWeight: 600 }}>
              {instructionText}
            </div>
            <button
              className="btn-outline-gradient"
              onClick={handleClose}
              style={{ padding: '8px 16px', fontSize: '0.8rem', marginTop: '12px' }}
            >
              ПОНЯТНО
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default PwaInstallCard;