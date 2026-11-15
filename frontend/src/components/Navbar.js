import React, { useContext, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ThemeContext } from '../context/ThemeContext';
import {
  LuPencilLine,
  LuChartColumn,
  LuUser,
  LuSettings,
  LuBell,
  LuMoon,
  LuSun,
  LuLogOut,
} from 'react-icons/lu';
import api from '../services/api';

function Navbar({ user, onLogout }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Загрузка уведомлений
  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 60000); // каждую минуту
      return () => clearInterval(interval);
    }
  }, [user]);

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data);
    } catch (e) {
      console.warn('Notifications endpoint not available:', e.message);
      setNotifications([]);
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      await loadNotifications();
    } catch (e) {
      console.error('Error marking notifications:', e);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const tabs = [
    { path: '/kpi-input', label: 'ВВОД KPI', icon: <LuPencilLine /> },
    { path: '/dashboard', label: 'РЕЙТИНГ', icon: <LuChartColumn /> },
    { path: '/profile', label: 'ПРОФИЛЬ', icon: <LuUser /> },
  ];
  if (['superadmin', 'admin', 'manager'].includes(user.role)) {
    tabs.push({ path: '/admin', label: 'АДМИН', icon: <LuSettings /> });
  }

  const initials = user.username.slice(0, 1).toUpperCase();

  return (
    <>
      <div className="app-header-bg" />

      <div className="topbar">
        <Link to="/" className="topbar-brand">KPI System</Link>
        <div className="topbar-right">
          {/* Кнопка уведомлений */}
          <div className="notif-wrap">
            <button 
              className="notif-bell" 
              onClick={(e) => { e.stopPropagation(); setNotifOpen(o => !o); }} 
              aria-label="Уведомления"
              type="button"
            >
              <LuBell />
              {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
            </button>

            {notifOpen && (
              <>
                <div className="notif-backdrop" onClick={() => setNotifOpen(false)} />
                <div className="notif-panel">
                  <div className="notif-head">
                    <span>УВЕДОМЛЕНИЯ</span>
                    <button onClick={markAllRead}>ПРОЧИТАТЬ ВСЕ</button>
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 && <div className="notif-empty">Пока пусто</div>}
                    {notifications.map(n => (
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

          <button className="topbar-avatar" onClick={() => setMenuOpen(o => !o)} aria-label="Меню пользователя">
            {initials}
          </button>
        </div>

        {menuOpen && (
          <>
            <div className="notif-backdrop" onClick={() => setMenuOpen(false)} />
            <div className="top-menu-dropdown glass-card" style={{ padding: '8px' }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--card-border)' }}>
                <div style={{ fontWeight: 700 }}>{user.username}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{user.role}</div>
              </div>
              <button
                className="tabbar-item"
                style={{ width: '100%', textAlign: 'left', flexDirection: 'row', padding: '10px 14px' }}
                onClick={() => { toggleTheme(); setMenuOpen(false); }}
              >
                <span className="tab-icon">{theme === 'light' ? <LuMoon /> : <LuSun />}</span>
                <span>ТЕМА</span>
              </button>
              <button
                className="tabbar-item"
                style={{ width: '100%', textAlign: 'left', flexDirection: 'row', padding: '10px 14px', color: 'var(--pink)' }}
                onClick={() => { setMenuOpen(false); onLogout(); }}
              >
                <span className="tab-icon"><LuLogOut /></span>
                <span>ВЫЙТИ</span>
              </button>
            </div>
          </>
        )}
      </div>

      <div className="desktop-nav">
        <div className="desktop-nav-inner">
          {tabs.map(t => (
            <Link
              key={t.path}
              to={t.path}
              className={`desktop-nav-item ${location.pathname === t.path ? 'active' : ''}`}
            >
              <span className="tab-icon">{t.icon}</span>
              <span>{t.label}</span>
            </Link>
          ))}
        </div>
      </div>

      <nav className="tabbar">
        {tabs.map(t => (
          <button
            key={t.path}
            className={`tabbar-item ${location.pathname === t.path ? 'active' : ''}`}
            onClick={() => navigate(t.path)}
          >
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

export default Navbar;