import React, { useState, useEffect } from 'react';
import { Container, Table, Button, Modal, Form, Tabs, Tab, Badge } from 'react-bootstrap';
import { kpiService, userService, reportService, groupService } from '../services/api';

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
  const [kpiForm, setKpiForm] = useState({
    name: '', coefficient: 1, type: 'number', max_value: 100, end_date: ''
  });
  const [userForm, setUserForm] = useState({
    username: '', password: '', role: 'user', group_id: null
  });
  const [reportForm, setReportForm] = useState({
    start_date: '', end_date: ''
  });

  // Загрузка списка админов + суперадмина
  useEffect(() => {
    if (user.role === 'superadmin') {
      loadAdmins();
    }
  }, [user.role, user.id, user.username]);

  const loadAdmins = async () => {
    try {
      let adminsList = [];
      
      if (user.role === 'superadmin') {
        const data = await groupService.getAdmins();
        adminsList = data.map(a => ({
          ...a,
          is_superadmin: false
        }));
        
        const superadminData = await groupService.getSuperadminInfo();
        adminsList.unshift({
          id: user.id,
          username: user.username,
          group_id: superadminData?.group_id || null,
          group_name: 'Моя группа',
          user_count: superadminData?.user_count || 0,
          kpi_count: superadminData?.kpi_count || 0,
          is_superadmin: true
        });
      }
      
      setAdmins(adminsList);
      
      // Восстанавливаем выбор из localStorage или выбираем суперадмина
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

  // Загрузка данных — БЕЗ useCallback, чтобы всегда реагировала на изменения
  useEffect(() => {
    if (user.role === 'superadmin' && selectedAdminId !== null) {
      loadDataForAdmin();
    } else if (user.role !== 'superadmin') {
      loadDataForAdmin();
    }
  }, [activeTab, selectedGroupId, selectedAdminId, user.role]);

  const loadDataForAdmin = async () => {
    console.log('🔄 loadDataForAdmin вызван:', {
      role: user.role,
      activeTab,
      selectedAdminId,
      selectedGroupId
    });

    try {
      if (activeTab === 'kpi') {
        let groupId = null;
        
        if (user.role === 'superadmin') {
          groupId = selectedGroupId;
          console.log('📊 Суперадмин запрашивает KPI для group_id:', groupId);
        }
        
        const data = await kpiService.getAll(groupId);
        console.log('📊 Получено KPI:', data.length, data);
        setKpis(data);
      } else if (activeTab === 'users') {
        let groupId = null;
        
        if (user.role === 'superadmin') {
          groupId = selectedGroupId;
          console.log('👥 Суперадмин запрашивает пользователей для group_id:', groupId);
        }
        
        const data = await userService.getAll(groupId);
        console.log('👥 Получено пользователей:', data.length, data);
        setUsers(data);
      }
    } catch (error) {
      console.error('❌ Error loading data:', error);
    }
  };

  const handleSelectAdmin = (admin) => {
    console.log('👑 Выбран админ:', admin);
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
        end_date: kpiForm.end_date || null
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
      
      if (user.role === 'superadmin') {
        await loadAdmins();
      }
    } catch (error) {
      alert('❌ Ошибка при сохранении KPI: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteKPI = async (id) => {
    if (window.confirm('Удалить KPI?')) {
      try {
        await kpiService.delete(id);
        if (user.role === 'superadmin') {
          await loadAdmins();
        }
      } catch (error) {
        alert('❌ Ошибка при удалении');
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
      
      if (user.role === 'superadmin') {
        await loadAdmins();
      }
    } catch (error) {
      alert('❌ Ошибка при сохранении пользователя: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleResetPassword = async (userId) => {
    const newPassword = prompt('Введите новый пароль:');
    if (newPassword) {
      try {
        await userService.resetPassword(userId, newPassword);
        alert('✅ Пароль изменен');
      } catch (error) {
        alert('❌ Ошибка при смене пароля');
      }
    }
  };

  const handleDownloadReport = async () => {
    if (!reportForm.start_date || !reportForm.end_date) {
      alert('❌ Укажите обе даты');
      return;
    }
    try {
      const groupId = user.role === 'superadmin' ? selectedGroupId : null;
      await reportService.downloadExcel(reportForm.start_date, reportForm.end_date, groupId);
      setShowReportModal(false);
    } catch (error) {
      alert('❌ Ошибка при скачивании отчета');
    }
  };

  const handleSetEndDateForAll = async () => {
    const endDate = prompt('Введите дату окончания (YYYY-MM-DD):');
    if (endDate) {
      try {
        const groupId = user.role === 'superadmin' ? selectedGroupId : null;
        await kpiService.setEndDateForAll(endDate, groupId);
      } catch (error) {
        alert('❌ Ошибка при установке даты');
      }
    }
  };

  const getAvailableRoles = () => {
  if (user.role === 'superadmin') {
    return [
      { value: 'user', label: 'Пользователь' },
      { value: 'manager', label: 'Менеджер' },
      { value: 'admin', label: 'Администратор' }
    ];
  } else if (user.role === 'admin') {
    return [
      { value: 'user', label: 'Пользователь' },
      { value: 'manager', label: 'Менеджер' }
    ];
  } else if (user.role === 'manager') {
    return [
      { value: 'user', label: 'Пользователь' }
    ];
  }
  return [];
};

  const getAvailableTabs = () => {
  const tabs = [{ key: 'kpi', title: '📊 KPI' }];
  
  // Вкладка "Пользователи" только для суперадмина и админа
  if (user.role === 'superadmin' || user.role === 'admin') {
    tabs.push({ key: 'users', title: '👥 Пользователи' });
  }
  
  // Вкладка "Отчёты" только для суперадмина и админа
  if (user.role === 'superadmin' || user.role === 'admin') {
    tabs.push({ key: 'reports', title: '📄 Отчеты' });
  }
  
  return tabs;
};

  return (
    <Container className="fade-in">
      <h2 className="page-title">⚙️ Панель администратора</h2>

      {user.role === 'superadmin' && (
        <div className="glass-card mb-4" style={{ padding: '20px' }}>
          <h5 style={{ fontWeight: '600', marginBottom: '16px' }}>👑 Выберите администратора:</h5>
          
          {admins.length === 0 ? (
            <p style={{ color: '#666' }}>Загрузка...</p>
          ) : (
            <div className="d-flex gap-2 flex-wrap">
              {admins.map(admin => (
                <Button
                  key={admin.id}
                  className={selectedAdminId === admin.id ? 'btn-gradient' : 'btn-outline-gradient'}
                  onClick={() => handleSelectAdmin(admin)}
                  style={{ minWidth: '220px' }}
                >
                  <div style={{ fontWeight: '600' }}>
                    {admin.is_superadmin ? '👑' : '👤'} {admin.username}
                  </div>
                  <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                    {admin.group_name || 'Без группы'} • {admin.user_count || 0} польз. • {admin.kpi_count || 0} KPI
                  </div>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="glass-card" style={{ padding: '24px' }}>
        <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
          {getAvailableTabs().map(tab => (
            <Tab key={tab.key} eventKey={tab.key} title={tab.title}>
              {tab.key === 'kpi' && (
                <>
                  <div className="d-flex gap-2 mb-4 flex-wrap">
                    <Button className="btn-gradient" onClick={() => setShowKPIModal(true)}>
                      ➕ Создать KPI
                    </Button>
                    {(user.role === 'superadmin' || user.role === 'admin') && (
                      <Button className="btn-outline-gradient" onClick={handleSetEndDateForAll}>
                        📅 Установить дату окончания
                      </Button>
                    )}
                  </div>

                  {kpis.length === 0 ? (
                    <div className="text-center py-5">
                      <p style={{ color: '#666', fontSize: '1.1rem' }}>KPI еще не созданы</p>
                    </div>
                  ) : (
                    <Table responsive hover className="mb-0">
                      <thead>
                        <tr>
                          <th>Название</th>
                          <th>Коэффициент</th>
                          <th>Тип</th>
                          <th>Дата окончания</th>
                          <th>Действия</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kpis.map(kpi => (
                          <tr key={kpi.id}>
                            <td style={{ fontWeight: '500' }}>{kpi.name}</td>
                            <td>{kpi.coefficient}</td>
                            <td>{kpi.type === 'number' ? '📊 Число' : '✓ Да/Нет'}</td>
                            <td>{kpi.end_date || 'Не указана'}</td>
                            <td>
                              <Button
                                size="sm"
                                className="btn-outline-gradient me-2"
                                onClick={() => {
                                  setEditingKPI(kpi);
                                  setKpiForm({
                                    name: kpi.name,
                                    coefficient: kpi.coefficient,
                                    type: kpi.type,
                                    max_value: kpi.max_value || 100,
                                    end_date: kpi.end_date || ''
                                  });
                                  setShowKPIModal(true);
                                }}
                              >
                                ✏️
                              </Button>
                              {(user.role === 'superadmin' || user.role === 'admin') && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => handleDeleteKPI(kpi.id)}
                                  style={{ borderRadius: '12px' }}
                                >
                                  🗑️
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
                  {(user.role === 'superadmin' || user.role === 'admin' || user.role === 'manager') && (
                    <Button
                      className="btn-gradient mb-4"
                      onClick={() => {
                        setEditingUser(null);
                        setUserForm({ username: '', password: '', role: 'user', group_id: null });
                        setShowUserModal(true);
                      }}
                    >
                      ➕ Создать пользователя
                    </Button>
                  )}

                  {users.length === 0 ? (
                    <div className="text-center py-5">
                      <p style={{ color: '#666', fontSize: '1.1rem' }}>Пользователи не найдены</p>
                    </div>
                  ) : (
                    <Table responsive hover className="mb-0">
                      <thead>
                        <tr>
                          <th>Логин</th>
                          <th>Роль</th>
                          <th>Дата создания</th>
                          <th>Действия</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <tr key={u.id}>
                            <td style={{ fontWeight: '500' }}>{u.username}</td>
                            <td>
                              <Badge className="badge-gradient">{u.role}</Badge>
                            </td>
                            <td>{u.created_at ? new Date(u.created_at).toLocaleDateString('ru-RU') : '-'}</td>
                            <td>
                              {(user.role === 'superadmin' || user.role === 'admin' || user.role === 'manager') && (
                                <>
                                  <Button
                                    size="sm"
                                    className="btn-outline-gradient me-2"
                                    onClick={() => {
                                      setEditingUser(u);
                                      setUserForm({
                                        username: u.username,
                                        password: '',
                                        role: u.role,
                                        group_id: u.group_id
                                      });
                                      setShowUserModal(true);
                                    }}
                                  >
                                    ✏️
                                  </Button>
                                  <Button
                                    size="sm"
                                    className="btn-outline-gradient"
                                    onClick={() => handleResetPassword(u.id)}
                                  >
                                    🔑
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
                  <div className="icon-gradient mx-auto mb-3" style={{ width: '80px', height: '80px', fontSize: '2rem' }}>
                    📊
                  </div>
                  <h4 style={{ fontWeight: '600', marginBottom: '16px' }}>Экспорт отчетов</h4>
                  <p className="text-muted mb-4">Скачайте отчет по KPI в формате Excel</p>
                  <Button
                    className="btn-gradient"
                    onClick={() => setShowReportModal(true)}
                    style={{ padding: '14px 48px', fontSize: '1.1rem' }}
                  >
                    📥 Скачать отчет
                  </Button>
                </div>
              )}
            </Tab>
          ))}
        </Tabs>
      </div>

      {/* KPI Modal */}
      <Modal show={showKPIModal} onHide={() => {
        setShowKPIModal(false);
        setEditingKPI(null);
        setKpiForm({ name: '', coefficient: 1, type: 'number', max_value: 100, end_date: '' });
      }}>
        <Modal.Header closeButton>
          <Modal.Title>{editingKPI ? 'Редактировать' : 'Создать'} KPI</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Название</Form.Label>
              <Form.Control type="text" value={kpiForm.name} onChange={(e) => setKpiForm({ ...kpiForm, name: e.target.value })} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Коэффициент</Form.Label>
              <Form.Control type="number" step="0.1" value={kpiForm.coefficient} onChange={(e) => setKpiForm({ ...kpiForm, coefficient: parseFloat(e.target.value) })} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Тип</Form.Label>
              <Form.Select value={kpiForm.type} onChange={(e) => setKpiForm({ ...kpiForm, type: e.target.value })}>
                <option value="number">Число</option>
                <option value="boolean">Выполнено/Не выполнено</option>
              </Form.Select>
            </Form.Group>
            {kpiForm.type === 'number' && (
              <Form.Group className="mb-3">
                <Form.Label>Максимальное значение</Form.Label>
                <Form.Control type="number" value={kpiForm.max_value} onChange={(e) => setKpiForm({ ...kpiForm, max_value: parseFloat(e.target.value) })} />
              </Form.Group>
            )}
            <Form.Group className="mb-3">
              <Form.Check type="checkbox" label="Установить дату окончания" checked={!!kpiForm.end_date} onChange={(e) => setKpiForm({ ...kpiForm, end_date: e.target.checked ? new Date().toISOString().split('T')[0] : '' })} />
              {kpiForm.end_date && <Form.Control type="date" value={kpiForm.end_date} onChange={(e) => setKpiForm({ ...kpiForm, end_date: e.target.value })} className="mt-2" />}
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => { setShowKPIModal(false); setEditingKPI(null); }}>Отмена</Button>
          <Button className="btn-gradient" onClick={handleSaveKPI}>Сохранить</Button>
        </Modal.Footer>
      </Modal>

      {/* User Modal */}
      <Modal show={showUserModal} onHide={() => {
        setShowUserModal(false);
        setEditingUser(null);
        setUserForm({ username: '', password: '', role: 'user', group_id: null });
      }}>
        <Modal.Header closeButton>
          <Modal.Title>{editingUser ? 'Редактировать' : 'Создать'} пользователя</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Логин</Form.Label>
              <Form.Control type="text" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} />
            </Form.Group>
            {!editingUser && (
              <Form.Group className="mb-3">
                <Form.Label>Пароль</Form.Label>
                <Form.Control type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              </Form.Group>
            )}
            <Form.Group className="mb-3">
              <Form.Label>Роль</Form.Label>
              <Form.Select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                {getAvailableRoles().map(role => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => { setShowUserModal(false); setEditingUser(null); }}>Отмена</Button>
          <Button className="btn-gradient" onClick={handleSaveUser}>Сохранить</Button>
        </Modal.Footer>
      </Modal>

      {/* Report Modal */}
      <Modal show={showReportModal} onHide={() => setShowReportModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Скачать отчет</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Дата начала</Form.Label>
              <Form.Control type="date" value={reportForm.start_date} onChange={(e) => setReportForm({ ...reportForm, start_date: e.target.value })} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Дата окончания</Form.Label>
              <Form.Control type="date" value={reportForm.end_date} onChange={(e) => setReportForm({ ...reportForm, end_date: e.target.value })} />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowReportModal(false)}>Отмена</Button>
          <Button className="btn-gradient" onClick={handleDownloadReport}>Скачать</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default AdminPanel;