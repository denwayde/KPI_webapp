import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { kpiService } from '../services/api';
import {
  LuPencilLine,
  LuChartColumn,  // было LuBarChart3
  LuCheck,
  LuPencil,
  LuSave,
  LuRefreshCw,
  LuClipboardList
} from 'react-icons/lu';
import CustomModal from '../components/CustomModal';
import PwaInstallCard from '../components/PwaInstallCard';

function KPIInput({ user }) {
  const [kpis, setKpis] = useState([]);
  const [values, setValues] = useState({});
  const [completed, setCompleted] = useState({});
  const [defaults, setDefaults] = useState([]);
  const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState({ show: false, title: '', message: '', type: 'info' });
  const showModal = (title, message, type) => setModal({ show: true, title, message, type });
  const [editingKpiId, setEditingKpiId] = useState(null);
  const [tempValue, setTempValue] = useState('');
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
      showModal('Успех', 'KPI успешно сохранены!', 'success');
      // alert('✅ KPI успешно сохранены!');
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (error) {
      // alert('❌ Ошибка при сохранении');
        showModal('Ошибка', 'Не удалось сохранить KPI', 'error');
    }
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <PwaInstallCard /> {/* <-- ДОБАВЛЕНО */}
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Загрузка...</span>
        </div>
         <CustomModal show={modal.show} onClose={() => setModal({ ...modal, show: false })} title={modal.title} message={modal.message} type={modal.type} />
      </Container>
    );
  }

  if (kpis.length === 0) {
    return (
      <Container className="fade-in">
        <PwaInstallCard /> {/* <-- ДОБАВЛЕНО */}
        <div className="glass-card glass-card-yellow" style={{ padding: '60px 40px', textAlign: 'center' }}>
          <LuClipboardList style={{ fontSize: '4rem', color: 'var(--muted)', marginBottom: '16px' }} />
          <h3 style={{ fontWeight: 700, marginBottom: '16px', textTransform: 'uppercase', fontSize: '1.1rem', letterSpacing: '0.05em' }}>
            KPI ЕЩЁ НЕ СОЗДАНЫ
          </h3>
          <p style={{ fontSize: '1rem', color: 'var(--muted)', marginBottom: '32px' }}>
            Администратор еще не создал показатели KPI.
          </p>
        </div>
         <CustomModal show={modal.show} onClose={() => setModal({ ...modal, show: false })} title={modal.title} message={modal.message} type={modal.type} />
      </Container>
    );
  }

  return (
    <Container className="fade-in">
      <PwaInstallCard /> {/* <-- ДОБАВЛЕНО */}
      <Row>
        {kpis.map(kpi => {
  const isBoolean = kpi.type === 'boolean';
  const isCompleted = completed[kpi.id];
  const cardClass = isBoolean 
    ? `glass-card boolean-kpi-card ${isCompleted ? 'status-completed' : 'status-not-completed'}`
    : 'glass-card';
  
  return (
    <Col key={kpi.id} md={6} lg={4} className="mb-4">
      <div 
        className={cardClass} 
        style={{ padding: '24px', height: '100%' }}
        onClick={isBoolean ? () => setCompleted({ ...completed, [kpi.id]: !isCompleted }) : undefined}
      >
        <div className="d-flex align-items-center mb-3">
          <div style={{
            width: '48px', height: '48px',
            background: 'linear-gradient(135deg, var(--blue), var(--violet))',
            borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: '1.3rem', marginRight: '12px',
            flexShrink: 0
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
            <div
  className="value-display"
  onClick={() => {
    setEditingKpiId(kpi.id);
    setTempValue(String(values[kpi.id] || 0));
  }}
>
  <span className="value-label">ЗНАЧЕНИЕ:</span>
  <span className="value-number">{values[kpi.id] || 0}</span>
  <LuPencil size={14} className="value-edit-icon" />
</div>

{editingKpiId === kpi.id && (
  <input
    type="number"
    className="value-input"
    autoFocus
    value={tempValue}
    onChange={(e) => setTempValue(e.target.value)}
    onBlur={() => {
      const v = parseFloat(tempValue);
      if (!isNaN(v)) setValues({ ...values, [kpi.id]: v });
      setEditingKpiId(null);
    }}
    onKeyDown={(e) => {
      if (e.key === 'Enter') e.target.blur();
      if (e.key === 'Escape') setEditingKpiId(null);
    }}
    placeholder="Можно со знаком минус (например -5)"
  />
)}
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
          <div className="boolean-status-text">
            СТАТУС: <span className={isCompleted ? 'text-completed' : 'text-not-completed'}>
              {isCompleted ? 'ВЫПОЛНЕНО' : 'НЕ ВЫПОЛНЕНО'}
            </span>
          </div>
        )}
      </div>
    </Col>
  );
})}
      </Row>

      <div className="d-flex gap-3 justify-content-center mt-4 mb-5 flex-wrap kpi-actions">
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
          ОТПРАВИТЬ
        </Button>
      </div>
       <CustomModal show={modal.show} onClose={() => setModal({ ...modal, show: false })} title={modal.title} message={modal.message} type={modal.type} />
    </Container>
  );
}

export default KPIInput;