import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeContext } from './context/ThemeContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import KPIInput from './pages/KPIInput';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import Navbar from './components/Navbar';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      const savedTheme = localStorage.getItem('theme') || 'light';
      
      console.log('🔐 Инициализация авторизации...');
      console.log('Токен в localStorage:', savedToken ? '✅ есть' : '❌ нет');
      console.log('User в localStorage:', savedUser ? '✅ есть' : '❌ нет');
      
      if (savedToken && savedUser) {
        try {
          // Проверяем валидность токена через запрос к серверу
          const response = await fetch('http://localhost:5000/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${savedToken}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const userData = await response.json();
            console.log('✅ Пользователь авторизован:', userData.username);
            setUser(userData);
          } else {
            console.log('❌ Токен невалиден, очищаем localStorage');
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          }
        } catch (error) {
          console.error('❌ Ошибка проверки токена:', error);
          // Если сервер недоступен, но токен есть — всё равно пускаем пользователя
          // чтобы не выбрасывать его при временных проблемах с сервером
          const parsedUser = JSON.parse(savedUser);
          console.log('⚠️ Сервер недоступен, используем сохранённые данные:', parsedUser.username);
          setUser(parsedUser);
        }
      } else {
        console.log('⚠️ Нет токена или пользователя в localStorage');
      }
      
      setTheme(savedTheme);
      setLoading(false);
    };

    initAuth();
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.body.setAttribute('data-bs-theme', newTheme);
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <div className="spinner-border text-light" role="status">
          <span className="visually-hidden">Загрузка...</span>
        </div>
      </div>
    );
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Router>
        <div className={`app-container ${theme}`} data-bs-theme={theme}>
          {user && <Navbar user={user} onLogout={handleLogout} />}
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/kpi-input" /> : <Login onLogin={handleLogin} />} />
            <Route 
              path="/dashboard" 
              element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/kpi-input" 
              element={user ? <KPIInput user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/profile" 
              element={user ? <Profile user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/admin" 
              element={user && ['superadmin', 'admin', 'manager'].includes(user.role) ? 
                <AdminPanel user={user} /> : <Navigate to="/login" />} 
            />
            <Route path="/" element={<Navigate to={user ? "/kpi-input" : "/login"} />} />
          </Routes>
        </div>
      </Router>
    </ThemeContext.Provider>
  );
}

export default App;