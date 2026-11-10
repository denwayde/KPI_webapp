import React, { useState, useEffect, useContext } from 'react';
import { Container, Form, Button, Row, Col } from 'react-bootstrap';
import { ThemeContext } from '../context/ThemeContext';
import { authService, kpiService } from '../services/api';

function Profile({ user }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [kpis, setKpis] = useState([]);
  const [defaults, setDefaults] = useState({});
  const [competitionMode, setCompetitionMode] = useState(user.competition_mode);
  const [notificationTime, setNotificationTime] = useState(user.notification_time || '09:00');
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notifications_enabled === true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const kpiList = await kpiService.getAll();
      setKpis(kpiList);

      const defaultValues = await kpiService.getDefaults();
      const newDefaults = {};
      defaultValues.forEach(d => {
        newDefaults[d.kpi_id] = d.default_value;
      });
      setDefaults(newDefaults);
    } catch (error) {
      console.error('❌ Error loading profile data:', error);
      setKpis([]);
    } finally {
      setLoading(false);
    }
  };

  const handleThemeChange = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    await authService.updateTheme(newTheme);
    toggleTheme();
  };

  const handleCompetitionModeChange = async (enabled) => {
    await authService.toggleCompetitionMode(enabled);
    setCompetitionMode(enabled);
  };

  // При изменении времени — автоматически выключаем оповещения (без алерта)
  const handleTimeChange = async (newTime) => {
    setNotificationTime(newTime);
    
    // Если оповещения были включены — выключаем их автоматически
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      try {
        await authService.updateNotifications(newTime, false);
      } catch (error) {
        console.error('❌ Error updating notifications:', error);
      }
    }
  };

  // Ручное переключение ползунка — с алертом
  const handleToggleNotifications = async (enabled) => {
    try {
      await authService.updateNotifications(notificationTime, enabled);
      setNotificationsEnabled(enabled);
      
      if (enabled) {
        alert(`✅ Оповещения включены на ${notificationTime}`);
      } else {
        alert('✅ Оповещения выключены');
      }
    } catch (error) {
      alert('❌ Ошибка при сохранении настроек');
    }
  };

  const handleSaveDefaults = async () => {
    try {
      for (const kpi of kpis) {
        if (defaults[kpi.id] !== undefined) {
          await kpiService.saveDefault(kpi.id, defaults[kpi.id]);
        }
      }
      alert('✅ Значения по умолчанию сохранены!');
    } catch (error) {
      alert('❌ Ошибка при сохранении');
    }
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Загрузка...</span>
        </div>
      </Container>
    );
  }

  return (
    <Container className="fade-in">
      <h2 className="page-title">👤 Личный кабинет</h2>

      <Row>
        <Col md={6} className="mb-4">
          <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
            <h4 style={{ fontWeight: '600', marginBottom: '24px' }}>⚙️ Настройки</h4>
            
            <Form.Group className="mb-4">
              <Form.Check
                type="switch"
                label="Темная тема"
                checked={theme === 'dark'}
                onChange={handleThemeChange}
                style={{ fontSize: '1.1rem' }}
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Check
                type="switch"
                label="Режим соревнований"
                checked={competitionMode}
                onChange={(e) => handleCompetitionModeChange(e.target.checked)}
                style={{ fontSize: '1.1rem' }}
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label style={{ fontWeight: '500', marginBottom: '8px', display: 'block' }}>
                ⏰ Время оповещения
              </Form.Label>
              <Form.Control
                type="time"
                value={notificationTime}
                onChange={(e) => handleTimeChange(e.target.value)}
                style={{ maxWidth: '200px', marginBottom: '12px' }}
              />
              <Form.Check
                type="switch"
                label="Включить оповещения"
                checked={notificationsEnabled}
                onChange={(e) => handleToggleNotifications(e.target.checked)}
                style={{ fontSize: '1rem' }}
              />
              <small style={{ color: '#888', fontSize: '0.85rem', marginTop: '6px', display: 'block' }}>
                {notificationsEnabled 
                  ? `✓ Оповещения активны на ${notificationTime}` 
                  : 'Оповещения выключены'}
              </small>
            </Form.Group>

            <div className="mt-4 p-3" style={{ 
              background: 'rgba(102, 126, 234, 0.1)',
              borderRadius: '16px'
            }}>
              <h6 style={{ fontWeight: '600', marginBottom: '8px' }}>👤 Информация</h6>
              <p className="mb-1"><strong>Логин:</strong> {user.username}</p>
              <p className="mb-0"><strong>Роль:</strong> {user.role}</p>
            </div>
          </div>
        </Col>

        <Col md={6} className="mb-4">
          <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
            <h4 style={{ fontWeight: '600', marginBottom: '24px' }}>📊 Значения по умолчанию</h4>
            
            <div className="mb-4 p-3" style={{ 
              background: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(102, 126, 234, 0.08)',
              borderRadius: '12px',
              border: `1px solid ${theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(102, 126, 234, 0.15)'}`
            }}>
              <p style={{ 
                margin: 0, 
                color: theme === 'dark' ? 'rgba(255, 255, 255, 0.85)' : '#555',
                fontSize: '0.9rem',
                lineHeight: '1.5'
              }}>
                <strong>💡 Как это работает:</strong> Здесь вы можете установить значения по умолчанию для ваших KPI. 
                Это то количество, которое вы считаете своим стандартом выполнения на 100% (например, 20 страниц книги или 1 час спорта). 
                Эти значения будут автоматически подставляться на странице ввода, чтобы вам не приходилось настраивать ползунки каждый день.
              </p>
            </div>

            {kpis.length === 0 ? (
              <div className="text-center py-4">
                <p style={{ color: '#666', fontSize: '1rem' }}>
                  KPI еще не созданы администратором
                </p>
              </div>
            ) : (
              <>
                {kpis.map(kpi => (
                  <Form.Group key={kpi.id} className="mb-3">
                    <Form.Label style={{ fontWeight: '500' }}>{kpi.name}</Form.Label>
                    {kpi.type === 'number' ? (
                      <>
                        <Form.Range
                          min={0}
                          max={kpi.max_value || 100}
                          value={defaults[kpi.id] || 0}
                          onChange={(e) => setDefaults({...defaults, [kpi.id]: parseFloat(e.target.value)})}
                        />
                        <div className="text-end" style={{ fontSize: '0.9rem', color: '#667eea', fontWeight: '600' }}>
                          {defaults[kpi.id] || 0}
                        </div>
                      </>
                    ) : (
                      <Form.Check
                        type="switch"
                        label="Выполнено"
                        checked={defaults[kpi.id] || false}
                        onChange={(e) => setDefaults({...defaults, [kpi.id]: e.target.checked ? 1 : 0})}
                      />
                    )}
                  </Form.Group>
                ))}

                <Button 
                  variant="gradient"
                  className="btn-gradient w-100 mt-3"
                  onClick={handleSaveDefaults}
                >
                  💾 Сохранить значения
                </Button>
              </>
            )}
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default Profile;