import React, { useState, useEffect, useContext } from 'react';
import { Container, Form, Button, Row, Col } from 'react-bootstrap';
import { ThemeContext } from '../context/ThemeContext';
import { authService, kpiService } from '../services/api';
import {
  LuSettings,
  LuChartColumn,  // было LuBarChart3
  LuMoon,
  LuSun,
  LuSwords,
  LuBell,
  LuBellOff,
  LuUser,
  LuSave,
  LuLightbulb
} from 'react-icons/lu';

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
      console.error('Error loading profile data:', error);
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

  const handleTimeChange = async (newTime) => {
    setNotificationTime(newTime);
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      try {
        await authService.updateNotifications(newTime, false);
      } catch (error) {
        console.error('Error updating notifications:', error);
      }
    }
  };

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
      <Row>
        <Col md={6} className="mb-4">
          <div className="glass-card glass-card-blue" style={{ padding: '24px', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
              <LuSettings style={{ fontSize: '1.5rem', color: 'var(--blue)' }} />
              <h4 style={{ fontWeight: 700, marginBottom: 0, textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>
                НАСТРОЙКИ
              </h4>
            </div>

            <Form.Group className="mb-4">
              <Form.Check
                type="switch"
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', textTransform: 'uppercase', fontSize: '0.85rem', fontWeight: 600 }}>
                    {theme === 'light' ? <LuMoon /> : <LuSun />}
                    {theme === 'light' ? 'ТЁМНАЯ ТЕМА' : 'СВЕТЛАЯ ТЕМА'}
                  </span>
                }
                checked={theme === 'dark'}
                onChange={handleThemeChange}
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Check
                type="switch"
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', textTransform: 'uppercase', fontSize: '0.85rem', fontWeight: 600 }}>
                    <LuSwords />
                    РЕЖИМ СОРЕВНОВАНИЙ
                  </span>
                }
                checked={competitionMode}
                onChange={(e) => handleCompetitionModeChange(e.target.checked)}
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '0.85rem', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <LuBell />
                ВРЕМЯ ОПОВЕЩЕНИЯ
              </Form.Label>
              <Form.Control
                type="time"
                value={notificationTime}
                onChange={(e) => handleTimeChange(e.target.value)}
                style={{ maxWidth: '200px', marginBottom: '12px' }}
              />
              <Form.Check
                type="switch"
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', textTransform: 'uppercase', fontSize: '0.85rem', fontWeight: 600 }}>
                    {notificationsEnabled ? <LuBell /> : <LuBellOff />}
                    {notificationsEnabled ? 'ВКЛЮЧИТЬ ОПОВЕЩЕНИЯ' : 'ВЫКЛЮЧИТЬ ОПОВЕЩЕНИЯ'}
                  </span>
                }
                checked={notificationsEnabled}
                onChange={(e) => handleToggleNotifications(e.target.checked)}
              />
              <small style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: '6px', display: 'block' }}>
                {notificationsEnabled
                  ? `✓ Оповещения активны на ${notificationTime}`
                  : 'Оповещения выключены'}
              </small>
            </Form.Group>

            <div className="mt-4 p-3" style={{
              background: 'rgba(37, 99, 235, 0.08)',
              borderRadius: '16px'
            }}>
              <h6 style={{ fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <LuUser />
                ИНФОРМАЦИЯ
              </h6>
              <p className="mb-1" style={{ fontSize: '0.9rem' }}><strong>ЛОГИН:</strong> {user.username}</p>
              <p className="mb-0" style={{ fontSize: '0.9rem' }}><strong>РОЛЬ:</strong> {user.role}</p>
            </div>
          </div>
        </Col>

        <Col md={6} className="mb-4">
          <div className="glass-card glass-card-green" style={{ padding: '24px', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
  <LuChartColumn style={{ fontSize: '1.5rem', color: 'var(--green)' }} />
  <h4 style={{ fontWeight: 700, marginBottom: 0, textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>
    ЗНАЧЕНИЯ ПО УМОЛЧАНИЮ
  </h4>
</div>

            <div className="mb-4 p-3" style={{
              background: 'rgba(16, 185, 129, 0.08)',
              borderRadius: '12px',
              border: '1px solid rgba(16, 185, 129, 0.2)'
            }}>
              <p style={{
                margin: 0,
                color: 'var(--muted)',
                fontSize: '0.85rem',
                lineHeight: '1.5',
                display: 'flex',
                gap: '8px'
              }}>
                <LuLightbulb style={{ color: 'var(--green)', flexShrink: 0, marginTop: '2px' }} />
                <span>
                  <strong>КАК ЭТО РАБОТАЕТ:</strong> Здесь вы можете установить значения по умолчанию для ваших KPI.
                  Это то количество, которое вы считаете своим стандартом выполнения на 100% (например, 20 страниц книги или 1 час спорта).
                  Эти значения будут автоматически подставляться на странице ввода, чтобы вам не приходилось настраивать ползунки каждый день.
                </span>
              </p>
            </div>

            {kpis.length === 0 ? (
              <div className="text-center py-4">
                <p style={{ color: 'var(--muted)', fontSize: '1rem' }}>
                  KPI еще не созданы администратором
                </p>
              </div>
            ) : (
              <>
                {kpis.map(kpi => (
                  <Form.Group key={kpi.id} className="mb-3">
                    <Form.Label style={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.04em' }}>
                      {kpi.name}
                    </Form.Label>
                    {kpi.type === 'number' ? (
                      <>
                        <Form.Range
                          min={0}
                          max={kpi.max_value || 100}
                          value={defaults[kpi.id] || 0}
                          onChange={(e) => setDefaults({ ...defaults, [kpi.id]: parseFloat(e.target.value) })}
                        />
                        <div className="text-end" style={{ fontSize: '0.9rem', color: 'var(--blue)', fontWeight: 700 }}>
                          {defaults[kpi.id] || 0}
                        </div>
                      </>
                    ) : (
                      <Form.Check
                        type="switch"
                        label="ВЫПОЛНЕНО"
                        checked={defaults[kpi.id] || false}
                        onChange={(e) => setDefaults({ ...defaults, [kpi.id]: e.target.checked ? 1 : 0 })}
                      />
                    )}
                  </Form.Group>
                ))}

                <Button
                  variant="gradient"
                  className="btn-gradient w-100 mt-3"
                  onClick={handleSaveDefaults}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <LuSave />
                  СОХРАНИТЬ ЗНАЧЕНИЯ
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