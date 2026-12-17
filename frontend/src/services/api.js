import axios from 'axios';

// 1. Единая настройка базового URL
const API_URL = 
  process.env.REACT_APP_API_URL || 
  process.env.VITE_API_URL || 
  (process.env.NODE_ENV === 'development' ? 'http://localhost:5000/api' : '/api');

// 2. Создаем инстанс axios
const api = axios.create({
  baseURL: API_URL,
});

// 3. Перехватчик запросов: автоматически добавляем токен ко всем запросам
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 4. Перехватчик ответов: обрабатываем 401 (истекший токен) глобально
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ==========================================
// 5. СЕРВИСЫ (используют настроенный выше api)
// ==========================================

export const authService = {
  login: async (username, password, rememberMe = true) => {
    const response = await api.post('/auth/login', { username, password, rememberMe });
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    return response.data;
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  updateTheme: async (theme) => {
    await api.put('/auth/theme', { theme });
  },
  toggleCompetitionMode: async (enabled) => {
    await api.put('/auth/competition-mode', { enabled });
  },
  updateNotifications: async (notification_time, notifications_enabled) => {
    await api.put('/auth/notifications', { notification_time, notifications_enabled });
  },
  changePassword: async (currentPassword, newPassword) => {
    const response = await api.put('/auth/change-password', { currentPassword, newPassword });
    return response.data;
  }
};

export const kpiService = {
  getAll: async (groupId = null) => {
    const params = groupId ? `?group_id=${groupId}` : '';
    const response = await api.get(`/kpi${params}`);
    return response.data;
  },
  create: async (kpi) => {
    const response = await api.post('/kpi', kpi);
    return response.data;
  },
  update: async (id, kpi) => {
    await api.put(`/kpi/${id}`, kpi);
  },
  delete: async (id) => {
    await api.delete(`/kpi/${id}`);
  },
  setEndDateForAll: async (endDate, groupId = null) => {
    await api.put('/kpi/set-end-date/all', { end_date: endDate, group_id: groupId });
  },
  getRecords: async (date) => {
    const response = await api.get(`/kpi/records?date=${date}`);
    return response.data;
  },
  saveRecord: async (record) => {
    await api.post('/kpi/records', record);
  },
  getDefaults: async () => {
    const response = await api.get('/kpi/defaults');
    return response.data;
  },
  saveDefault: async (kpiId, value) => {
    await api.post('/kpi/defaults', { kpi_id: kpiId, default_value: value });
  },
  getRanking: async (date, groupId = null) => {
    const params = groupId ? `?date=${date}&group_id=${groupId}` : `?date=${date}`;
    const response = await api.get(`/kpi/ranking${params}`);
    return response.data;
  },
  getGroupsRanking: async () => {
    const response = await api.get('/kpi/groups-ranking');
    return response.data;
  },
  getRankingByGroup: async (date, groupId, isMy = false) => {
    const params = isMy 
      ? `?date=${date}&is_my=true` 
      : `?date=${date}&group_id=${groupId}`;
    const response = await api.get(`/kpi/ranking-by-group${params}`);
    return response.data;
  },
  getSpeed: async (userId) => {
    const response = await api.get(`/kpi/speed/${userId}`);
    return response.data;
  }
};

export const groupService = {
  getAll: async () => {
    const response = await api.get('/groups');
    return response.data;
  },
  getAdmins: async () => {
    const response = await api.get('/groups/admins');
    return response.data;
  },
  getSuperadminInfo: async () => {
    const response = await api.get('/groups/superadmin-info');
    return response.data;
  },
  create: async (group) => {
    const response = await api.post('/groups', group);
    return response.data;
  },
  update: async (id, group) => {
    await api.put(`/groups/${id}`, group);
  },
  delete: async (id) => {
    await api.delete(`/groups/${id}`);
  },
  getStats: async (id) => {
    const response = await api.get(`/groups/${id}/stats`);
    return response.data;
  }
};

export const userService = {
  getAll: async (groupId = null) => {
    const params = groupId ? `?group_id=${groupId}` : '';
    const response = await api.get(`/users${params}`);
    return response.data;
  },
  create: async (user) => {
    const response = await api.post('/users', user);
    return response.data;
  },
  update: async (id, user) => {
    await api.put(`/users/${id}`, user);
  },
  // ДОБАВЛЕНО: Метод удаления пользователя для кнопки в модалке
  delete: async (id) => {
    await api.delete(`/users/${id}`);
  },
  resetPassword: async (id, newPassword) => {
    await api.put(`/users/${id}/reset-password`, { newPassword });
  },
  updateNotifications: async (id, notification_time, notifications_enabled) => {
    await api.put(`/users/${id}/notifications`, { notification_time, notifications_enabled });
  }
};

export const reportService = {
  downloadExcel: async (startDate, endDate, groupId = null) => {
    const params = groupId ? `&group_id=${groupId}` : '';
    const response = await api.get(
      `/reports/excel?start_date=${startDate}&end_date=${endDate}${params}`,
      { responseType: 'blob' }
    );
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `kpi-report-${startDate}-to-${endDate}.xlsx`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
};

// ==========================================
// 6. ЭКСПОРТ УНИВЕРСАЛЬНОГО API
// ==========================================
export { api };
export default api;