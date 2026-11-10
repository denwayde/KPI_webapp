import React, { useContext, useState } from 'react';
import { Nav, Container, Button } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { ThemeContext } from '../context/ThemeContext';

function Navbar({ user, onLogout }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const menuItems = [
    { path: '/kpi-input', label: 'Ввод KPI', icon: '✏️' },
    { path: '/dashboard', label: 'Рейтинг', icon: '📊' },
    { path: '/profile', label: 'Профиль', icon: '👤' },
  ];

  // Менеджер тоже видит ссылку на админку
  if (['superadmin', 'admin', 'manager'].includes(user.role)) {
    menuItems.push({ path: '/admin', label: 'Админ', icon: '⚙️' });
  }

  return (
    <div className="navbar-custom">
      <Container>
        <div className="d-flex justify-content-between align-items-center">
          <h3 className="mb-0" style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: '700',
            fontSize: '1.5rem'
          }}>
            KPI System
          </h3>

          <div className="d-none d-md-flex align-items-center">
            <Nav className="flex-row me-4">
              {menuItems.map(item => (
                <Nav.Link 
                  key={item.path}
                  as={Link} 
                  to={item.path}
                  className={location.pathname === item.path ? 'active' : ''}
                  style={{
                    textTransform: 'uppercase',
                    fontWeight: '400',
                    fontSize: '0.85rem',
                    letterSpacing: '0.5px'
                  }}
                >
                  <span className="neon-icon">{item.icon}</span> {item.label}
                </Nav.Link>
              ))}
            </Nav>
            
            <div className="d-flex align-items-center">
              <Button 
                variant="outline-gradient" 
                onClick={toggleTheme} 
                className="me-2"
                style={{ borderRadius: '12px', padding: '8px 12px' }}
              >
                {theme === 'light' ? '🌙' : '☀️'}
              </Button>
              <span style={{ 
                fontWeight: '600',
                fontSize: '0.95rem',
                color: '#667eea'
              }}>
                {user.username}
              </span>
              <Button 
                variant="outline-gradient" 
                onClick={onLogout}
                className="ms-2"
                style={{ borderRadius: '12px', padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Выйти
              </Button>
            </div>
          </div>

          <div className="d-md-none d-flex align-items-center">
            <Button 
              variant="outline-gradient" 
              onClick={toggleTheme} 
              className="me-2"
              style={{ borderRadius: '12px', padding: '8px 12px' }}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </Button>
            <button 
              className="hamburger-btn"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Меню"
            >
              <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
              <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
              <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-menu mt-3">
            <div className="mobile-menu-header">
              <span style={{ 
                fontWeight: '600',
                fontSize: '1rem',
                color: '#667eea'
              }}>
                {user.username}
              </span>
              <Button 
                variant="outline-gradient" 
                onClick={onLogout}
                style={{ borderRadius: '12px', padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Выйти
              </Button>
            </div>
            <Nav className="flex-column">
              {menuItems.map(item => (
                <Nav.Link 
                  key={item.path}
                  as={Link} 
                  to={item.path}
                  className={location.pathname === item.path ? 'active' : ''}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    textTransform: 'uppercase',
                    fontWeight: '400',
                    fontSize: '0.9rem',
                    letterSpacing: '0.5px',
                    padding: '12px 16px',
                    borderBottom: '1px solid rgba(102, 126, 234, 0.1)'
                  }}
                >
                  <span className="neon-icon">{item.icon}</span> {item.label}
                </Nav.Link>
              ))}
            </Nav>
          </div>
        )}
      </Container>
    </div>
  );
}

export default Navbar;