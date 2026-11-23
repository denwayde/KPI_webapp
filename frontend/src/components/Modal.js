import React from 'react';
import { LuX, LuCheck, LuCircleAlert, LuInfo } from 'react-icons/lu'; // <-- ИСПРАВЛЕНО ЗДЕСЬ

function Modal({ show, onClose, title, message, type = 'info', onConfirm }) {
  if (!show) return null;

  const icons = {
    success: <LuCheck size={28} color="var(--green)" />,
    error: <LuCircleAlert size={28} color="var(--pink)" />, // <-- ИСПРАВЛЕНО ЗДЕСЬ
    info: <LuInfo size={28} color="var(--blue)" />,
    warning: <LuCircleAlert size={28} color="#f59e0b" /> // <-- ИСПРАВЛЕНО ЗДЕСЬ
  };
  return (
    <>
      <div className="notif-backdrop" onClick={onClose} style={{ zIndex: 2000 }} />
      <div className="glass-card" style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 'calc(100vw - 40px)',
        maxWidth: '420px',
        padding: '28px 24px',
        zIndex: 2001,
        animation: 'popIn 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)'
      }}>
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--muted)',
            display: 'flex'
          }}
        >
          <LuX size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          {icons[type]}
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
            {title}
          </h3>
        </div>

        <p style={{
          fontSize: '0.95rem',
          color: 'var(--muted)',
          lineHeight: 1.5,
          marginBottom: '20px'
        }}>
          {message}
        </p>

        <button
          className="btn-gradient"
          onClick={onConfirm || onClose}
          style={{ width: '100%', padding: '12px' }}
        >
          ПОНЯТНО
        </button>
      </div>
    </>
  );
}

export default Modal;