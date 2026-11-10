import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { kpiService } from '../services/api';

function KPIInput({ user }) {
  const [kpis, setKpis] = useState([]);
  const [values, setValues] = useState({});
  const [completed, setCompleted] = useState({});
  const [defaults, setDefaults] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
  try {
    const kpiList = await kpiService.getAll();
    setKpis(kpiList);

    // Загружаем значения по умолчанию (для кнопки "По умолчанию")
    const defaultValues = await kpiService.getDefaults();
    setDefaults(defaultValues);

    const newValues = {};
    const newCompleted = {};

    // Всегда начинаем с нулей
    kpiList.forEach(kpi => {
      newValues[kpi.id] = 0;
      newCompleted[kpi.id] = false;
    });

    setValues(newValues);
    setCompleted(newCompleted);
  } catch (error) {
    console.error('Error loading KPI data:', error);
  } finally {
    setLoading(false);
  }
};

  // Функция применения значений по умолчанию
  const applyDefaults = () => {
    const newValues = {};
    const newCompleted = {};
    
    kpis.forEach(kpi => {
      const defaultVal = defaults.find(d => d.kpi_id === kpi.id);
      if (kpi.type === 'number') {
        newValues[kpi.id] = defaultVal ? defaultVal.default_value : 0;
      } else {
        newCompleted[kpi.id] = defaultVal ? Boolean(defaultVal.default_value) : false;
      }
    });
    
    setValues(newValues);
    setCompleted(newCompleted);
  };

  const handleSave = async () => {
  try {
    for (const kpi of kpis) {
      await kpiService.saveRecord({
        kpi_id: kpi.id,
        value: kpi.type === 'number' ? values[kpi.id] : null,
        completed: kpi.type === 'boolean' ? (completed[kpi.id] ? 1 : 0) : null,
        date: today
      });
    }
    
    // Зануление инпутов после сохранения
    const resetValues = {};
    const resetCompleted = {};
    kpis.forEach(kpi => {
      resetValues[kpi.id] = 0;
      resetCompleted[kpi.id] = false;
    });
    setValues(resetValues);
    setCompleted(resetCompleted);

    alert('✅ KPI успешно сохранены!');
    
    // Задержка для визуального обновления перед переходом
    setTimeout(() => {
      navigate('/dashboard');
    }, 500);
    
  } catch (error) {
    console.error(error);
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

  if (kpis.length === 0) {
    return (
      <Container className="fade-in">
        <div className="glass-card" style={{ padding: '60px 40px', textAlign: 'center' }}>
          <div className="icon-gradient mx-auto mb-4" style={{ width: '100px', height: '100px', fontSize: '3rem' }}>
            📋
          </div>
          <h3 style={{ fontWeight: '600', marginBottom: '16px', color: '#333' }}>
            KPI еще не созданы
          </h3>
          <p style={{ fontSize: '1.1rem', color: '#666', marginBottom: '32px' }}>
            Администратор еще не создал показатели KPI.<br />
            Пожалуйста, обратитесь к администратору или подождите.
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="fade-in">
      <h2 className="page-title">✏️ Ввод KPI за {today}</h2>
      
      <Row>
        {kpis.map(kpi => (
          <Col key={kpi.id} md={6} lg={4} className="mb-4">
            <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
              <div className="d-flex align-items-center mb-3">
                <div className="icon-gradient me-3" style={{ width: '48px', height: '48px' }}>
                  {kpi.type === 'number' ? '📊' : '✓'}
                </div>
                <div>
                  <h5 style={{ fontWeight: '600', marginBottom: '4px' }}>{kpi.name}</h5>
                  <small style={{ color: '#667eea', fontWeight: '500' }}>
                    Коэффициент: {kpi.coefficient}
                  </small>
                </div>
              </div>
              
              {kpi.type === 'number' ? (
                <Form.Group>
                  <Form.Label style={{ fontWeight: '500' }}>
                    Значение: <span style={{ color: '#667eea', fontWeight: '700' }}>{values[kpi.id] || 0}</span>
                  </Form.Label>
                  <Form.Range
                    min={0}
                    max={kpi.max_value || 100}
                    value={values[kpi.id] || 0}
                    onChange={(e) => setValues({...values, [kpi.id]: parseFloat(e.target.value)})}
                  />
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.85rem', color: '#999' }}>
                    <span>0</span>
                    <span>{kpi.max_value || 100}</span>
                  </div>
                </Form.Group>
              ) : (
                <Form.Check
                  type="switch"
                  label="Выполнено"
                  checked={completed[kpi.id] || false}
                  onChange={(e) => setCompleted({...completed, [kpi.id]: e.target.checked})}
                  style={{ fontSize: '1.1rem', marginTop: '10px' }}
                />
              )}
            </div>
          </Col>
        ))}
      </Row>

      <div className="d-flex gap-3 justify-content-center mt-4 mb-5 flex-wrap">
  <Button 
    variant="gradient"
    className="btn-gradient btn-neon-glow"
    onClick={applyDefaults}
    style={{ 
      padding: '16px 56px', 
      fontSize: '1.15rem', 
      fontWeight: '600',
      letterSpacing: '0.5px',
      minWidth: '220px'
    }}
  >
    🔄 По умолчанию
  </Button>
  <Button 
    variant="gradient" 
    className="btn-gradient btn-neon-glow"
    onClick={handleSave}
    style={{ 
      padding: '16px 56px', 
      fontSize: '1.15rem', 
      fontWeight: '600', 
      letterSpacing: '0.5px',
      minWidth: '220px'
    }}
  >
    💾 Сохранить KPI
  </Button>
</div>
    </Container>
  );
}

export default KPIInput;