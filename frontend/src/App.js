import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeContext } from './context/ThemeContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import KPIInput from './pages/KPIInput';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import Navbar from './components/Navbar';
import AddToHomeScreen from './components/AddToHomeScreen';
import { authService } from './services/api';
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

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Router>
        <div className="app-shell">
          {user && <Navbar user={user} onLogout={() => { authService.logout(); setUser(null); }} />}
          <div className="app-content">
            <Routes>
              <Route path="/login" element={user ? <Navigate to="/kpi-input" /> : <Login onLogin={setUser} />} />
              <Route path="/dashboard" element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} />
              <Route path="/kpi-input" element={user ? <KPIInput user={user} /> : <Navigate to="/login" />} />
              <Route path="/profile" element={user ? <Profile user={user} /> : <Navigate to="/login" />} />
              <Route path="/admin" element={user && ['superadmin','admin','manager'].includes(user.role) ? <AdminPanel user={user} /> : <Navigate to="/login" />} />
              <Route path="/" element={<Navigate to={user ? '/kpi-input' : '/login'} />} />
            </Routes>
          </div>
          <AddToHomeScreen />
        </div>
      </Router>
    </ThemeContext.Provider>
  );
}

export default App;