import React, { useState, useEffect } from 'react';
import api from '../services/api';

function NotificationBell({ user }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const unread = items.filter(i => !i.is_read).length;

  const load = async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 60000); // раз в минуту
    return () => clearInterval(t);
  }, []);

  // Browser push для новых уведомлений
  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') Notification.requestPermission();
    const latest = items[0];
    if (latest && !latest.is_read && Notification.permission === 'granted') {
      new Notification('KPI System', { body: latest.message });
    }
  }, [items.length]);

  const markAll = async () => {
    await api.put('/notifications/read-all');
    load();
    setOpen(false);
  };

  return (
    <div className="notif-wrap">
      <button className="notif-bell" onClick={() => setOpen(o => !o)} aria-label="Уведомления">
        🔔
        {unread > 0 && <span className="notif-badge">{unread}</span>}
      </button>

      {open && (
        <>
          <div className="notif-backdrop" onClick={() => setOpen(false)} />
          <div className="notif-panel">
            <div className="notif-head">
              <span>Уведомления</span>
              <button onClick={markAll}>Прочитать все</button>
            </div>
            <div className="notif-list">
              {items.length === 0 && <div className="notif-empty">Пока пусто</div>}
              {items.map(n => (
                <div key={n.id} className={`notif-item ${n.is_read ? 'read' : ''}`}>
                  <div className="notif-msg">{n.message}</div>
                  <div className="notif-time">{new Date(n.created_at).toLocaleString('ru-RU')}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;