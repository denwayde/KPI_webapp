import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeContext } from './context/ThemeContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import KPIInput from './pages/KPIInput';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import Navbar from './components/Navbar';
// import AddToHomeScreen from './components/AddToHomeScreen';
import { authService } from './services/api';
import InstallPrompt from './components/InstallPrompt';
import InstallPromptPostLogin from './components/InstallPromptPostLogin';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      const savedTheme = localStorage.getItem('theme') || 'light';
      if (savedToken && savedUser) {
        try {
          const userData = await authService.getMe();
          setUser(userData);
        } catch (e) {
          setUser(JSON.parse(savedUser));
        }
      }
      setTheme(savedTheme);
      setLoading(false);
    })();
  }, []);

  // Ключевое исправление тёмной темы: атрибут на <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
  }, [theme]);

  // Запрос разрешения на уведомления после успешного логина
useEffect(() => {
  if (!user) return;
  if (!('Notification' in window)) {
    console.warn('Браузер не поддерживает уведомления');
    return;
  }
  if (Notification.permission === 'default') {
    // Спрашиваем разрешение при следующем взаимодействии (логин уже произошёл)
    Notification.requestPermission().then(permission => {
      console.log('Разрешение на уведомления:', permission);
      if (permission === 'granted') {
        new Notification('KPI System', {
          body: 'Уведомления активированы!',
          icon: '/logo192.png'
        });
      }
    });
  }
}, [user]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  if (loading) {
    return (
      <div className="app-shell">
        <div className="app-header-bg" />
        <div className="app-content d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
          <div className="spinner-border text-light" role="status" />
        </div>
      </div>
    );
  }

    // Если пользователь НЕ залогинен, показываем ТОЛЬКО экран логина на весь экран без отступов
  if (!user) {
    return (
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <Router>
          <div className="login-fullscreen-wrapper">
            <Routes>
              <Route path="*" element={<Login onLogin={setUser} />} />
            </Routes>
          </div>
        </Router>
      </ThemeContext.Provider>
    );
  }

  // Если пользователь залогинен, показываем основной интерфейс
  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Router>
        <div className="app-shell">
          <Navbar user={user} onLogout={() => { authService.logout(); setUser(null); }} />
          <div className="app-content">
            <Routes>
              <Route path="/dashboard" element={<Dashboard user={user} />} />
              <Route path="/kpi-input" element={<KPIInput user={user} />} />
              <Route path="/profile" element={<Profile user={user} />} />
              <Route path="/admin" element={['superadmin','admin','manager'].includes(user.role) ? <AdminPanel user={user} /> : <Navigate to="/kpi-input" />} />
              <Route path="/" element={<Navigate to="/kpi-input" />} />
            </Routes>
          </div>
          <InstallPromptPostLogin /> {/* Компонент из Шага 2 */}
        </div>
      </Router>
    </ThemeContext.Provider>
  );
}

export default App;