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
      const interval = setInterval(loadNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [user]);

  // Escape закрывает любые оверлеи
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { setNotifOpen(false); setMenuOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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

  // Топбар поднимается над backdrop, когда открыт любой оверлей
  const overlayOpen = notifOpen || menuOpen;

  return (
    <>

  <div className="app-header-bg" aria-hidden="true"></div>
      <div className={`topbar ${overlayOpen ? 'topbar--overlay-open' : ''}`}>
        <Link className="topbar-brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="8"  width="3" height="6.5" rx="1" fill="currentColor" opacity="0.55"/>
              <rect x="6.5" y="4"  width="3" height="10.5" rx="1" fill="currentColor" opacity="0.8"/>
              <rect x="11.5" y="1" width="3" height="13.5" rx="1" fill="currentColor"/>
            </svg>
          </span>
          <span className="brand-word">KPI<span className="brand-accent">TRACK</span></span>
        </Link>
        <div className="topbar-right">
          {/* Уведомления */}
          <div className="notif-wrap">
            <button
              className="notif-bell"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                setNotifOpen(o => !o);
              }}
              aria-label="Уведомления"
              type="button"
            >
              <LuBell />
              {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
            </button>

            {notifOpen && (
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
            )}
          </div>

          {/* Аватар + дропдаун в общем relative-контейнере */}
          <div className="avatar-wrap">
            <button
              className="topbar-avatar"
              onClick={(e) => {
                e.stopPropagation();
                setNotifOpen(false);
                setMenuOpen(o => !o);
              }}
              aria-label="Меню пользователя"
              type="button"
            >
              {initials}
            </button>

            {menuOpen && (
              <div className="top-menu-dropdown glass-card">
                <div className="top-menu-head">
                  <div className="top-menu-name">{user.username}</div>
                  <div className="top-menu-role">{user.role}</div>
                </div>
                <button
                  className="top-menu-item"
                  type="button"
                  onClick={() => { toggleTheme(); setMenuOpen(false); }}
                >
                  <span className="tab-icon">{theme === 'light' ? <LuMoon /> : <LuSun />}</span>
                  <span>ТЕМА</span>
                </button>
                <button
                  className="top-menu-item top-menu-item--danger"
                  type="button"
                  onClick={() => { setMenuOpen(false); onLogout(); }}
                >
                  <span className="tab-icon"><LuLogOut /></span>
                  <span>ВЫЙТИ</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ОДИН общий backdrop для обоих оверлеев — ВНЕ topbar */}
      {overlayOpen && (
        <div
          className="notif-backdrop"
          onClick={() => { setNotifOpen(false); setMenuOpen(false); }}
        ></div>
      )}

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