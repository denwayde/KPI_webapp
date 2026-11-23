import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import { ThemeContext } from './context/ThemeContext';
import { authService } from './services/api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import KPIInput from './pages/KPIInput';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import Navbar from './components/Navbar';

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [loading, setLoading] = useState(true);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-bs-theme', newTheme);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);

    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (token && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
      } catch (e) {
        console.error('Ошибка парсинга пользователя:', e);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }

    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    localStorage.removeItem('user');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg, #eef2f7)'
      }}>
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Загрузка...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <Router>
          <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--bg, #eef2f7)',
            zIndex: 99999,
            padding: '20px',
            boxSizing: 'border-box',
            overflow: 'auto'
          }}>
            <div style={{ width: '100%', maxWidth: '480px' }}>
              <Login onLogin={handleLogin} />
            </div>
          </div>
        </Router>
      </ThemeContext.Provider>
    );
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Router>
        <div className="app-shell">
          <Navbar user={user} onLogout={handleLogout} />
          <div className="app-content">
            <Routes>
              <Route path="/dashboard" element={<Dashboard user={user} />} />
              <Route path="/kpi-input" element={<KPIInput user={user} />} />
              <Route path="/profile" element={<Profile user={user} />} />
              <Route
                path="/admin"
                element={
                  ['superadmin', 'admin', 'manager'].includes(user.role) ? (
                    <AdminPanel user={user} />
                  ) : (
                    <Navigate to="/kpi-input" />
                  )
                }
              />
              <Route path="/" element={<Navigate to="/kpi-input" />} />
              <Route path="*" element={<Navigate to="/kpi-input" />} />
            </Routes>
          </div>
        </div>
      </Router>
    </ThemeContext.Provider>
  );
}

export default App;