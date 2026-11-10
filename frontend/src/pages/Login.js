import React, { useState } from 'react';
import { Container, Form, Button, InputGroup } from 'react-bootstrap';
import { authService } from '../services/api';

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await authService.login(username, password, rememberMe);
      console.log('✅ Логин успешен:', response.user);
      onLogin(response.user);
    } catch (err) {
      console.error('❌ Ошибка логина:', err);
      setError('Неверный логин или пароль');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
      <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '450px', padding: '40px' }}>
        <div className="text-center mb-4">
          <div className="icon-gradient mx-auto mb-3" style={{ width: '80px', height: '80px', fontSize: '2rem' }}>
            📊
          </div>
          <h2 style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: '700'
          }}>
            KPI System
          </h2>
          <p className="text-muted">Войдите в систему</p>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ borderRadius: '12px' }}>
            {error}
          </div>
        )}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label style={{ fontWeight: '500' }}>Логин</Form.Label>
            <Form.Control
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Введите логин"
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label style={{ fontWeight: '500' }}>Пароль</Form.Label>
            <InputGroup>
              <Form.Control
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Введите пароль"
              />
              <Button
                variant="outline-secondary"
                onClick={() => setShowPassword(!showPassword)}
                style={{ 
                  borderTopLeftRadius: '0',
                  borderBottomLeftRadius: '0',
                  borderLeft: 'none'
                }}
                type="button"
              >
                {showPassword ? '🙈' : '👁️'}
              </Button>
            </InputGroup>
          </Form.Group>

          <Form.Group className="mb-4">
            <Form.Check
              type="checkbox"
              label="Запомнить меня на 30 дней"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ fontSize: '0.95rem' }}
            />
          </Form.Group>

          <Button 
            type="submit" 
            className="w-100 btn-gradient btn-neon-glow"
            disabled={loading}
            style={{ padding: '14px', fontSize: '1.1rem' }}
          >
            {loading ? '⏳ Вход...' : 'Войти'}
          </Button>
        </Form>
      </div>
    </Container>
  );
}

export default Login;