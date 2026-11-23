import React from 'react';
import { LuX, LuCheck, LuCircleAlert, LuInfo } from 'react-icons/lu';

export default function CustomModal({ show, onClose, title, message, type = 'info' }) {
  if (!show) return null;

  const icons = {
    success: <LuCheck size={28} color="var(--green)" />,
    error: <LuCircleAlert size={28} color="var(--pink)" />,
    info: <LuInfo size={28} color="var(--blue)" />,
  };

  return (
    <>
      <div className="custom-modal-backdrop" onClick={onClose} />
      <div className="glass-card custom-modal-content">
        <button className="custom-modal-close" onClick={onClose}><LuX size={20} /></button>
        <div className="d-flex align-items-center gap-3 mb-3">
          {icons[type]}
          <h5 style={{ fontWeight: 800, margin: 0, textTransform: 'uppercase', fontSize: '1rem' }}>{title}</h5>
        </div>
        <p style={{ color: 'var(--muted)', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '20px' }}>{message}</p>
        <button className="btn-gradient w-100" onClick={onClose} style={{ padding: '12px' }}>ПОНЯТНО</button>
      </div>
    </>
  );
}