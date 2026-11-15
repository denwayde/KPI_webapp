import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { kpiService } from '../services/api';
import {
  LuPencilLine,
  LuChartColumn,  // было LuBarChart3
  LuCheck,
  LuSave,
  LuRefreshCw,
  LuClipboardList
} from 'react-icons/lu';

function KPIInput({ user }) {
  const [kpis, setKpis] = useState([]);
  const [values, setValues] = useState({});
  const [completed, setCompleted] = useState({});
  const [defaults, setDefaults] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const kpiList = await kpiService.getAll();
      setKpis(kpiList);

      const defaultValues = await kpiService.getDefaults();
      setDefaults(defaultValues);

      const newValues = {};
      const newCompleted = {};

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
      const resetValues = {};
      const resetCompleted = {};
      kpis.forEach(kpi => {
        resetValues[kpi.id] = 0;
        resetCompleted[kpi.id] = false;
      });
      setValues(resetValues);
      setCompleted(resetCompleted);
      alert('✅ KPI успешно сохранены!');
      setTimeout(() => navigate('/dashboard'), 500);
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

  if (kpis.length === 0) {
    return (
      <Container className="fade-in">
        <div className="glass-card glass-card-yellow" style={{ padding: '60px 40px', textAlign: 'center' }}>
          <LuClipboardList style={{ fontSize: '4rem', color: 'var(--muted)', marginBottom: '16px' }} />
          <h3 style={{ fontWeight: 700, marginBottom: '16px', textTransform: 'uppercase', fontSize: '1.1rem', letterSpacing: '0.05em' }}>
            KPI ЕЩЁ НЕ СОЗДАНЫ
          </h3>
          <p style={{ fontSize: '1rem', color: 'var(--muted)', marginBottom: '32px' }}>
            Администратор еще не создал показатели KPI.
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="fade-in">
      <Row>
        {kpis.map(kpi => (
          <Col key={kpi.id} md={6} lg={4} className="mb-4">
            <div className="glass-card" style={{ padding: '24px', height: '100%' }}>
              <div className="d-flex align-items-center mb-3">
                <div style={{
                  width: '48px', height: '48px',
                  background: 'linear-gradient(135deg, var(--blue), var(--violet))',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: '1.3rem', marginRight: '12px'
                }}>
                  { kpi.type === 'number' ? <LuChartColumn /> : <LuCheck /> }
                </div>
                <div>
                  <h5 style={{ fontWeight: 700, marginBottom: '4px', fontSize: '1rem' }}>{kpi.name}</h5>
                  <small style={{ color: 'var(--blue)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.05em' }}>
                    КОЭФФИЦИЕНТ: {kpi.coefficient}
                  </small>
                </div>
              </div>

              {kpi.type === 'number' ? (
                <Form.Group>
                  <Form.Label style={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.04em' }}>
                    ЗНАЧЕНИЕ: <span style={{ color: 'var(--blue)', fontWeight: 700 }}>{values[kpi.id] || 0}</span>
                  </Form.Label>
                  <Form.Range
                    min={0}
                    max={kpi.max_value || 100}
                    value={values[kpi.id] || 0}
                    onChange={(e) => setValues({ ...values, [kpi.id]: parseFloat(e.target.value) })}
                  />
                  <div className="d-flex justify-content-between" style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    <span>0</span>
                    <span>{kpi.max_value || 100}</span>
                  </div>
                </Form.Group>
              ) : (
                <Form.Check
                  type="switch"
                  label="ВЫПОЛНЕНО"
                  checked={completed[kpi.id] || false}
                  onChange={(e) => setCompleted({ ...completed, [kpi.id]: e.target.checked })}
                  style={{ fontSize: '0.9rem', textTransform: 'uppercase', fontWeight: 600, marginTop: '10px' }}
                />
              )}
            </div>
          </Col>
        ))}
      </Row>

      <div className="d-flex gap-3 justify-content-center mt-4 mb-5 flex-wrap">
        <Button
          variant="outline-gradient"
          className="btn-outline-gradient"
          onClick={applyDefaults}
          style={{ padding: '14px 32px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <LuRefreshCw />
          ПО УМОЛЧАНИЮ
        </Button>
        <Button
          variant="gradient"
          className="btn-gradient btn-neon-glow"
          onClick={handleSave}
          style={{ padding: '14px 48px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <LuSave />
          СОХРАНИТЬ KPI
        </Button>
      </div>
    </Container>
  );
}

export default KPIInput;