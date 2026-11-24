import React, { useState, useEffect, useRef } from 'react';
import { Container, Table, Button, Modal, Form, Tabs, Tab, Badge } from 'react-bootstrap';
import { kpiService, userService, reportService, groupService } from '../services/api';
import CustomModal from '../components/CustomModal';
import {
  LuChartColumn,
  LuUsers,
  LuFileText,
  LuCrown,
  LuUser,
  LuPlus,
  LuCalendar,
  LuPencil,
  LuTrash2,
  LuKey,
  LuDownload,
} from 'react-icons/lu';

const STORAGE_KEY = 'adminPanel_selectedAdmin';

function AdminPanel({ user }) {
  const [activeTab, setActiveTab] = useState('kpi');
  const [selectedAdminId, setSelectedAdminId] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [kpis, setKpis] = useState([]);
  const [users, setUsers] = useState([]);
  const [showKPIModal, setShowKPIModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [editingKPI, setEditingKPI] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [modal, setModal] = useState({ show: false, title: '', message: '', type: 'info' });
  const showModal = (t, m, type) => setModal({ show: true, title: t, message: m, type });

  const [kpiForm, setKpiForm] = useState({
    name: '', coefficient: 1, type: 'number', max_value: 100, end_date: '',
  });
  const [userForm, setUserForm] = useState({
    username: '', password: '', role: 'user', group_id: null,
  });
  const [reportForm, setReportForm] = useState({
    start_date: '', end_date: '',
  });

  const lastTapTimeKPI = useRef({});
  const lastTapTimeUser = useRef({});

  const handleDoubleAction = (id, action, tapMapRef) => {
    if (!tapMapRef?.current) return;
    const now = Date.now();
    const lastTap = tapMapRef.current[id] || 0;
    if (lastTap > 0 && (now - lastTap) < 350) {
      action();
      tapMapRef.current[id] = 0;
    } else {
      tapMapRef.current[id] = now;
    }
  };

  const loadAdmins = async () => {
    try {
      let adminsList = [];
      if (user.role === 'superadmin') {
        const data = await groupService.getAdmins();
        adminsList = data.map(a => ({ ...a, is_superadmin: false }));

        const superadminData = await groupService.getSuperadminInfo();
        adminsList.unshift({
          id: user.id,
          username: user.username,
          group_id: superadminData?.group_id || null,
          group_name: 'Моя группа',
          user_count: superadminData?.user_count || 0,
          kpi_count: superadminData?.kpi_count || 0,
          is_superadmin: true,
        });
      }

      setAdmins(adminsList);

      const savedSelection = localStorage.getItem(STORAGE_KEY);
      let initialAdminId = null;
      if (savedSelection && adminsList.find(a => a.id === parseInt(savedSelection))) {
        initialAdminId = parseInt(savedSelection);
      } else if (adminsList.length > 0) {
        initialAdminId = adminsList[0].id;
      }

      if (initialAdminId) {
        const selectedAdmin = adminsList.find(a => a.id === initialAdminId);
        if (selectedAdmin) {
          setSelectedAdminId(selectedAdmin.id);
          setSelectedGroupId(selectedAdmin.group_id);
        }
      }
    } catch (error) {
      console.error('Error loading admins:', error);
    }
  };

  const loadData = async () => {
    try {
      if (activeTab === 'kpi') {
        const groupId = user.role === 'superadmin' ? selectedGroupId : null;
        const data = await kpiService.getAll(groupId);
        setKpis(data);
      } else if (activeTab === 'users') {
        const groupId = user.role === 'superadmin' ? selectedGroupId : null;
        const data = await userService.getAll(groupId);
        setUsers(data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  useEffect(() => {
    if (user.role === 'superadmin') {
      loadAdmins();
    }
  }, [user.role, user.id, user.username]);

  useEffect(() => {
    if (user.role === 'superadmin' && selectedAdminId !== null) {
      loadData();
    } else if (user.role !== 'superadmin') {
      loadData();
    }
  }, [activeTab, selectedGroupId, selectedAdminId, user.role]);

  const handleSelectAdmin = (admin) => {
    setSelectedAdminId(admin.id);
    setSelectedGroupId(admin.group_id);
    localStorage.setItem(STORAGE_KEY, admin.id.toString());
    setActiveTab('kpi');
  };

  const handleSaveKPI = async () => {
    try {
      const payload = {
        name: kpiForm.name,
        coefficient: kpiForm.coefficient,
        type: kpiForm.type,
        max_value: kpiForm.max_value,
        end_date: kpiForm.end_date || null,
      };
      if (user.role === 'superadmin') {
        payload.group_id = selectedGroupId;
      }

      if (editingKPI) {
        await kpiService.update(editingKPI.id, payload);
      } else {
        await kpiService.create(payload);
      }
      setShowKPIModal(false);
      setEditingKPI(null);
      setKpiForm({ name: '', coefficient: 1, type: 'number', max_value: 100, end_date: '' });
      if (user.role === 'superadmin') await loadAdmins();
      loadData();
    } catch (error) {
      showModal('Ошибка', 'Не удалось сохранить KPI', 'error');
    }
  };

  const handleDeleteKPI = async (id) => {
    if (window.confirm('Удалить KPI?')) {
      try {
        await kpiService.delete(id);
        if (user.role === 'superadmin') await loadAdmins();
        loadData();
      } catch (error) {
        showModal('Ошибка', 'Ошибка при удалении');
      }
    }
  };

  const handleSaveUser = async () => {
    try {
      const payload = { ...userForm };
      if (user.role === 'superadmin') {
        payload.group_id = selectedGroupId;
      }

      if (editingUser) {
        await userService.update(editingUser.id, payload);
      } else {
        await userService.create(payload);
      }
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({ username: '', password: '', role: 'user', group_id: null });
      if (user.role === 'superadmin') await loadAdmins();
      loadData();
    } catch (error) {
      showModal('Ошибка', 'Ошибка при сохранении пользователя: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await userService.delete(id);
      if (user.role === 'superadmin') await loadAdmins();
      loadData();
    } catch (err) {
      showModal('Ошибка', 'Не удалось удалить пользователя');
    }
  };

  const handleResetPassword = async (userId) => {
    const newPassword = prompt('Введите новый пароль:');
    if (newPassword) {
      try {
        await userService.resetPassword(userId, newPassword);
        showModal('✅ Пароль изменен');
      } catch (error) {
        showModal('Ошибка', 'Ошибка при смене пароля');
      }
    }
  };

  const handleDownloadReport = async () => {
    if (!reportForm.start_date || !reportForm.end_date) {
      showModal('Ошибка', 'Укажите обе даты');
      return;
    }
    try {
      const groupId = user.role === 'superadmin' ? selectedGroupId : null;
      await reportService.downloadExcel(reportForm.start_date, reportForm.end_date, groupId);
      setShowReportModal(false);
    } catch (error) {
      showModal('Ошибка', 'Ошибка при скачивании отчета');
    }
  };

  const handleSetEndDateForAll = async () => {
    const endDate = prompt('Введите дату окончания (YYYY-MM-DD):');
    if (endDate) {
      try {
        const groupId = user.role === 'superadmin' ? selectedGroupId : null;
        await kpiService.setEndDateForAll(endDate, groupId);
        loadData();
      } catch (error) {
        showModal('Ошибка', 'Ошибка при установке даты');
      }
    }
  };

  const openEditKPIModal = (kpi) => {
    setEditingKPI(kpi);
    setKpiForm({
      name: kpi.name,
      coefficient: kpi.coefficient,
      type: kpi.type,
      max_value: kpi.max_value || 100,
      end_date: kpi.end_date || '',
    });
    setShowKPIModal(true);
  };

  const openEditUserModal = (u) => {
    setEditingUser(u);
    setUserForm({
      username: u.username,
      password: '',
      role: u.role,
      group_id: u.group_id,
    });
    setShowUserModal(true);
  };

  const getAvailableRoles = () => {
    if (user.role === 'superadmin') {
      return [
        { value: 'user', label: 'Пользователь' },
        { value: 'manager', label: 'Менеджер' },
        { value: 'admin', label: 'Администратор' },
      ];
    } else if (user.role === 'admin') {
      return [
        { value: 'user', label: 'Пользователь' },
        { value: 'manager', label: 'Менеджер' },
      ];
    } else if (user.role === 'manager') {
      return [{ value: 'user', label: 'Пользователь' }];
    }
    return [];
  };

  const getAvailableTabs = () => {
    const tabs = [{ key: 'kpi', label: 'KPI', icon: <LuChartColumn /> }];
    if (user.role === 'superadmin' || user.role === 'admin') {
      tabs.push({ key: 'users', label: 'ПОЛЬЗОВАТЕЛИ', icon: <LuUsers /> });
    }
    if (user.role === 'superadmin' || user.role === 'admin') {
      tabs.push({ key: 'reports', label: 'ОТЧЁТЫ', icon: <LuFileText /> });
    }
    return tabs;
  };

  const rowTapStyle = {
    cursor: 'pointer',
    userSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
    touchAction: 'manipulation',
  };

  const labelStyle = { textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.05em' };
  const titleStyle = { textTransform: 'uppercase', fontSize: '1rem', fontWeight: 700, letterSpacing: '0.05em' };

  const canManage = user.role === 'superadmin' || user.role === 'admin';
  const canManageUsers = canManage || user.role === 'manager';

  return (
    <Container className="fade-in">
      {/* Селектор админов для суперадмина */}
      {user.role === 'superadmin' && (
        <div className="glass-card glass-card-blue mb-4" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <LuCrown style={{ fontSize: '1.3rem', color: 'var(--blue)' }} />
            <h5 style={{ fontWeight: 700, marginBottom: 0, textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>
              ВЫБЕРИТЕ АДМИНИСТРАТОРА
            </h5>
          </div>

          {admins.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>Загрузка...</p>
          ) : (
            <div className="d-flex gap-2 flex-wrap">
              {admins.map(admin => (
                <Button
                  key={admin.id}
                  className={selectedAdminId === admin.id ? 'btn-gradient' : 'btn-outline-gradient'}
                  onClick={() => handleSelectAdmin(admin)}
                  style={{ minWidth: '220px' }}
                >
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {admin.is_superadmin ? <LuCrown /> : <LuUser />}
                    {admin.username}
                  </div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {admin.group_name || 'Без группы'} • {admin.user_count || 0} польз. • {admin.kpi_count || 0} KPI
                  </div>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="glass-card" style={{ padding: '24px' }}>
        <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4 admin-tabs">
          {getAvailableTabs().map(tab => (
            <Tab
              key={tab.key}
              eventKey={tab.key}
              title={
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {tab.icon}
                  {tab.label}
                </span>
              }
            >
              {tab.key === 'kpi' && (
                <>
                  <div className="d-flex gap-2 mb-4 flex-wrap">
                    <Button className="btn-gradient" onClick={() => setShowKPIModal(true)}>
                      <LuPlus style={{ marginRight: '6px' }} />
                      СОЗДАТЬ KPI
                    </Button>
                    {canManage && (
                      <Button className="btn-outline-gradient" onClick={handleSetEndDateForAll}>
                        <LuCalendar style={{ marginRight: '6px' }} />
                        УСТАНОВИТЬ ДАТУ ОКОНЧАНИЯ
                      </Button>
                    )}
                  </div>

                  {kpis.length === 0 ? (
                    <div className="text-center py-5">
                      <p style={{ color: 'var(--muted)', fontSize: '1.1rem' }}>KPI еще не созданы</p>
                    </div>
                  ) : (
                    <Table responsive hover className="mb-0">
                      <thead>
                        <tr>
                          <th>НАЗВАНИЕ</th>
                          <th>КОЭФФИЦИЕНТ</th>
                          <th>ТИП</th>
                          <th>ДАТА ОКОНЧАНИЯ</th>
                          <th>ДЕЙСТВИЯ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kpis.map(kpi => (
                          <tr
                            key={kpi.id}
                            onClick={() => handleDoubleAction(kpi.id, () => openEditKPIModal(kpi), lastTapTimeKPI)}
                            style={rowTapStyle}
                          >
                            <td style={{ fontWeight: 500 }}>{kpi.name}</td>
                            <td>{kpi.coefficient}</td>
                            <td>{kpi.type === 'number' ? '📊 ЧИСЛО' : '✓ ДА/НЕТ'}</td>
                            <td>{kpi.end_date || 'Не указана'}</td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <Button
                                size="sm"
                                className="btn-outline-gradient me-2"
                                onClick={() => openEditKPIModal(kpi)}
                              >
                                <LuPencil />
                              </Button>
                              {canManage && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => handleDeleteKPI(kpi.id)}
                                  style={{ borderRadius: '12px' }}
                                >
                                  <LuTrash2 />
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </>
              )}

              {tab.key === 'users' && (
                <>
                  {canManageUsers && (
                    <Button
                      className="btn-gradient mb-4"
                      onClick={() => {
                        setEditingUser(null);
                        setUserForm({ username: '', password: '', role: 'user', group_id: null });
                        setShowUserModal(true);
                      }}
                    >
                      <LuPlus style={{ marginRight: '6px' }} />
                      СОЗДАТЬ ПОЛЬЗОВАТЕЛЯ
                    </Button>
                  )}

                  {users.length === 0 ? (
                    <div className="text-center py-5">
                      <p style={{ color: 'var(--muted)', fontSize: '1.1rem' }}>Пользователи не найдены</p>
                    </div>
                  ) : (
                    <Table responsive hover className="mb-0">
                      <thead>
                        <tr>
                          <th>ЛОГИН</th>
                          <th>РОЛЬ</th>
                          <th>ДАТА СОЗДАНИЯ</th>
                          <th>ДЕЙСТВИЯ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <tr
                            key={u.id}
                            onClick={() => handleDoubleAction(u.id, () => openEditUserModal(u), lastTapTimeUser)}
                            style={rowTapStyle}
                          >
                            <td style={{ fontWeight: 500 }}>{u.username}</td>
                            <td>
                              <Badge className="badge-gradient">{u.role.toUpperCase()}</Badge>
                            </td>
                            <td>{u.created_at ? new Date(u.created_at).toLocaleDateString('ru-RU') : '-'}</td>
                            <td onClick={(e) => e.stopPropagation()}>
                              {canManageUsers && (
                                <>
                                  <Button
                                    size="sm"
                                    className="btn-outline-gradient me-2"
                                    onClick={() => openEditUserModal(u)}
                                  >
                                    <LuChartColumn />
                                  </Button>
                                  <Button
                                    size="sm"
                                    className="btn-outline-gradient"
                                    onClick={() => handleResetPassword(u.id)}
                                  >
                                    <LuKey />
                                  </Button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </>
              )}

              {tab.key === 'reports' && (
                <div className="text-center" style={{ padding: '40px' }}>
                  <div style={{
                    width: '80px', height: '80px',
                    background: 'linear-gradient(135deg, var(--blue), var(--violet))',
                    borderRadius: '20px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: '2rem',
                    margin: '0 auto 16px',
                    boxShadow: '0 8px 24px rgba(37, 99, 235, 0.35)',
                  }}>
                    <LuFileText />
                  </div>
                  <h4 style={{ fontWeight: 700, marginBottom: '16px', textTransform: 'uppercase', fontSize: '1rem', letterSpacing: '0.05em' }}>
                    ЭКСПОРТ ОТЧЁТОВ
                  </h4>
                  <p style={{ color: 'var(--muted)', marginBottom: '24px' }}>Скачайте отчёт по KPI в формате Excel</p>
                  <Button
                    className="btn-gradient"
                    onClick={() => setShowReportModal(true)}
                    style={{ padding: '14px 48px', fontSize: '0.95rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                  >
                    <LuDownload />
                    СКАЧАТЬ ОТЧЁТ
                  </Button>
                </div>
              )}
            </Tab>
          ))}
        </Tabs>
      </div>

      {/* ===== KPI Modal ===== */}
      <Modal
        show={showKPIModal}
        onHide={() => {
          setShowKPIModal(false);
          setEditingKPI(null);
          setKpiForm({ name: '', coefficient: 1, type: 'number', max_value: 100, end_date: '' });
        }}
        dialogClassName="modal-glass"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title style={titleStyle}>
            {editingKPI ? 'РЕДАКТИРОВАТЬ' : 'СОЗДАТЬ'} KPI
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>НАЗВАНИЕ</Form.Label>
              <Form.Control
                type="text"
                value={kpiForm.name}
                onChange={(e) => setKpiForm({ ...kpiForm, name: e.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>КОЭФФИЦИЕНТ</Form.Label>
              <Form.Control
                type="number"
                step="0.1"
                value={kpiForm.coefficient}
                onChange={(e) => setKpiForm({ ...kpiForm, coefficient: parseFloat(e.target.value) })}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>ТИП</Form.Label>
              <Form.Select
                value={kpiForm.type}
                onChange={(e) => setKpiForm({ ...kpiForm, type: e.target.value })}
              >
                <option value="number">ЧИСЛО</option>
                <option value="boolean">ВЫПОЛНЕНО / НЕ ВЫПОЛНЕНО</option>
              </Form.Select>
            </Form.Group>
            {kpiForm.type === 'number' && (
              <Form.Group className="mb-3">
                <Form.Label style={labelStyle}>МАКСИМАЛЬНОЕ ЗНАЧЕНИЕ</Form.Label>
                <Form.Control
                  type="number"
                  value={kpiForm.max_value}
                  onChange={(e) => setKpiForm({ ...kpiForm, max_value: parseFloat(e.target.value) })}
                />
              </Form.Group>
            )}
            <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                label={<span style={labelStyle}>УСТАНОВИТЬ ДАТУ ОКОНЧАНИЯ</span>}
                checked={!!kpiForm.end_date}
                onChange={(e) => setKpiForm({
                  ...kpiForm,
                  end_date: e.target.checked ? new Date().toISOString().split('T')[0] : '',
                })}
              />
              {kpiForm.end_date && (
                <Form.Control
                  type="date"
                  value={kpiForm.end_date}
                  onChange={(e) => setKpiForm({ ...kpiForm, end_date: e.target.value })}
                  className="mt-2"
                />
              )}
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer className="modal-footer-custom">
          <div className="modal-actions-primary">
            <Button
              variant="link"
              className="btn-modal-ghost"
              onClick={() => { setShowKPIModal(false); setEditingKPI(null); }}
            >
              ОТМЕНА
            </Button>
            <Button className="btn-gradient btn-modal-save" onClick={handleSaveKPI}>
              СОХРАНИТЬ
            </Button>
          </div>

          {editingKPI && canManage && (
            <Button
              variant="link"
              className="btn-modal-danger"
              onClick={() => {
                if (window.confirm(`Удалить KPI "${editingKPI.name}"?`)) {
                  handleDeleteKPI(editingKPI.id);
                  setShowKPIModal(false);
                  setEditingKPI(null);
                }
              }}
            >
              <LuTrash2 size={15} />
              УДАЛИТЬ KPI
            </Button>
          )}
        </Modal.Footer>
      </Modal>

      {/* ===== User Modal ===== */}
      <Modal
        show={showUserModal}
        onHide={() => {
          setShowUserModal(false);
          setEditingUser(null);
          setUserForm({ username: '', password: '', role: 'user', group_id: null });
        }}
        dialogClassName="modal-glass"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title style={titleStyle}>
            {editingUser ? 'РЕДАКТИРОВАТЬ' : 'СОЗДАТЬ'} ПОЛЬЗОВАТЕЛЯ
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>ЛОГИН</Form.Label>
              <Form.Control
                type="text"
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
              />
            </Form.Group>
            {!editingUser && (
              <Form.Group className="mb-3">
                <Form.Label style={labelStyle}>ПАРОЛЬ</Form.Label>
                <Form.Control
                  type="password"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                />
              </Form.Group>
            )}
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>РОЛЬ</Form.Label>
              <Form.Select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              >
                {getAvailableRoles().map(role => (
                  <option key={role.value} value={role.value}>{role.label.toUpperCase()}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer className="modal-footer-custom">
          <div className="modal-actions-primary">
            <Button
              variant="link"
              className="btn-modal-ghost"
              onClick={() => { setShowUserModal(false); setEditingUser(null); }}
            >
              ОТМЕНА
            </Button>
            <Button className="btn-gradient btn-modal-save" onClick={handleSaveUser}>
              СОХРАНИТЬ
            </Button>
          </div>

          {editingUser && canManage && (
            <Button
              variant="link"
              className="btn-modal-danger"
              onClick={() => {
                if (window.confirm(`Удалить пользователя "${editingUser.username}"?`)) {
                  handleDeleteUser(editingUser.id);
                  setShowUserModal(false);
                  setEditingUser(null);
                }
              }}
            >
              <LuTrash2 size={15} />
              УДАЛИТЬ ПОЛЬЗОВАТЕЛЯ
            </Button>
          )}
        </Modal.Footer>
      </Modal>

      {/* ===== Report Modal ===== */}
      <Modal
        show={showReportModal}
        onHide={() => setShowReportModal(false)}
        dialogClassName="modal-glass"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title style={titleStyle}>СКАЧАТЬ ОТЧЁТ</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>ДАТА НАЧАЛА</Form.Label>
              <Form.Control
                type="date"
                value={reportForm.start_date}
                onChange={(e) => setReportForm({ ...reportForm, start_date: e.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label style={labelStyle}>ДАТА ОКОНЧАНИЯ</Form.Label>
              <Form.Control
                type="date"
                value={reportForm.end_date}
                onChange={(e) => setReportForm({ ...reportForm, end_date: e.target.value })}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer className="modal-footer-custom">
          <div className="modal-actions-primary">
            <Button variant="link" className="btn-modal-ghost" onClick={() => setShowReportModal(false)}>
              ОТМЕНА
            </Button>
            <Button className="btn-gradient btn-modal-save" onClick={handleDownloadReport}>
              СКАЧАТЬ
            </Button>
          </div>
        </Modal.Footer>
      </Modal>

      {/* Custom Modal for alerts */}
      <CustomModal
        show={modal.show}
        onClose={() => setModal({ ...modal, show: false })}
        title={modal.title}
        message={modal.message}
        type={modal.type}
      />
    </Container>
  );
}

export default AdminPanel;