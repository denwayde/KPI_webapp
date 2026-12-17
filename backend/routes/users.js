import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../database/init.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

async function getOrCreateAdminGroup(adminId) {
  const admin = await db.get('SELECT group_id, role, username FROM users WHERE id = ?', [adminId]);
  
  if (admin && admin.group_id) {
    return admin.group_id;
  }

  // Для суперадмина группа называется по его логину, для остальных — "Группа админа {id}"
  const groupName = admin?.role === 'superadmin'
    ? `Группа ${admin.username}`
    : `Группа админа ${adminId}`;

  const groupResult = await db.run(
    'INSERT INTO groups (name, admin_id) VALUES (?, ?)',
    [groupName, adminId]
  );
  
  const newGroupId = groupResult.lastID;
  await db.run('UPDATE users SET group_id = ? WHERE id = ?', [newGroupId, adminId]);
  
  return newGroupId;
}

// Получить всех пользователей
router.get('/', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    let query = '';
    let params = [];

    if (req.user.role === 'superadmin') {
      query = 'SELECT id, username, role, group_id, created_at FROM users WHERE id != ?';
      params.push(req.user.id);

      if (req.query.group_id) {
        query += ' AND group_id = ?';
        params.push(req.query.group_id);
      }
    } else if (req.user.role === 'admin') {
      const groupId = await getOrCreateAdminGroup(req.user.id);
      query = `
        SELECT id, username, role, group_id, created_at 
        FROM users 
        WHERE role IN ('user', 'manager') 
        AND group_id = ?
      `;
      params.push(groupId);
    } else if (req.user.role === 'manager') {
      const groupId = await getOrCreateAdminGroup(req.user.id);
      query = `
        SELECT id, username, role, group_id, created_at 
        FROM users 
        WHERE role = 'user' 
        AND group_id = ?
      `;
      params.push(groupId);
    }

    query += ' ORDER BY created_at DESC';

    const users = await db.all(query, params);
    console.log('👥 Users query:', query, 'params:', params, 'result:', users.length);
    res.json(users);
  } catch (error) {
    console.error('❌ Ошибка получения пользователей:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/users/settings - обновление настроек пользователя
router.put('/settings', authenticateToken, async (req, res) => {
  try {
    const { notification_time, notifications_enabled, competition_mode } = req.body;
    
    const updates = [];
    const params = [];
    
    if (notification_time !== undefined) {
      updates.push('notification_time = ?');
      params.push(notification_time);
    }
    if (notifications_enabled !== undefined) {
      updates.push('notifications_enabled = ?');
      params.push(notifications_enabled ? 1 : 0);
    }
    if (competition_mode !== undefined) {
      updates.push('competition_mode = ?');
      params.push(competition_mode ? 1 : 0);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'Нет данных для обновления' });
    }
    
    params.push(req.user.id);
    await db.run(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка обновления настроек:', error);
    res.status(500).json({ error: error.message });
  }
});

// Создать пользователя
router.post('/', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { username, password, role, group_id } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Проверка прав на создание ролей
    if (req.user.role === 'admin') {
      if (!['user', 'manager'].includes(role)) {
        return res.status(403).json({ error: 'Admin can only create user or manager roles' });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let targetGroupId = group_id;
    let newAdminGroupId = null;

    if (req.user.role === 'superadmin') {
      if (role === 'admin') {
        // Суперадмин создает админа — для него создается собственная новая группа
        const groupResult = await db.run(
          'INSERT INTO groups (name, admin_id) VALUES (?, NULL)',
          [`Группа ${username}`]
        );
        newAdminGroupId = groupResult.lastID;
        targetGroupId = newAdminGroupId;
      } else {
        // Суперадмин создает user/manager:
        // - если указана существующая группа — пользователь попадает именно в нее;
        // - если группа не указана (создает "у себя") — в СВОЮ группу суперадмина,
        //   чтобы он видел суперадмина и KPI его группы.
        // Фантомные группы "Группа {username}" больше не создаются.
        if (targetGroupId) {
          const existingGroup = await db.get('SELECT id FROM groups WHERE id = ?', [targetGroupId]);
          if (!existingGroup) {
            targetGroupId = null;
          }
        }
        if (!targetGroupId) {
          targetGroupId = await getOrCreateAdminGroup(req.user.id);
        }
      }
    }
    // Если админ создает пользователя — в свою группу
    else if (req.user.role === 'admin') {
      targetGroupId = await getOrCreateAdminGroup(req.user.id);
    }

    const result = await db.run(
      'INSERT INTO users (username, password, role, group_id) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, role, targetGroupId]
    );

    if (role === 'admin' && newAdminGroupId) {
      await db.run(
        'UPDATE groups SET admin_id = ? WHERE id = ?',
        [result.lastID, newAdminGroupId]
      );
    }

    res.json({ 
      id: result.lastID, 
      username, 
      role, 
      group_id: targetGroupId 
    });
  } catch (error) {
    console.error('❌ Ошибка создания пользователя:', error);
    res.status(500).json({ error: error.message });
  }
});

// Обновить пользователя
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { username, role, group_id } = req.body;
    
    // Админ не может назначать admin или superadmin
    if (req.user.role === 'admin' && ['admin', 'superadmin'].includes(role)) {
      return res.status(403).json({ error: 'Admin cannot assign admin or superadmin role' });
    }

    await db.run(
      'UPDATE users SET username = ?, role = ?, group_id = ? WHERE id = ?',
      [username, role, group_id, req.params.id]
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// НОВЫЙ РОУТ: Удаление пользователя
// ==========================================
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    // Только superadmin и admin могут удалять пользователей
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const userIdToDelete = parseInt(req.params.id);

    // Защита от удаления самого себя
    if (userIdToDelete === req.user.id) {
      return res.status(400).json({ error: 'Нельзя удалить самого себя' });
    }

    // Проверка существования пользователя
    const userExists = await db.get('SELECT id, role FROM users WHERE id = ?', [userIdToDelete]);
    if (!userExists) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    // Админ не может удалить другого админа или суперадмина
    if (req.user.role === 'admin' && ['admin', 'superadmin'].includes(userExists.role)) {
      return res.status(403).json({ error: 'Администратор не может удалять других администраторов' });
    }

    // Каскадное удаление связанных данных (чтобы не было ошибок внешних ключей или мусора)
    // 1. Удаляем записи KPI пользователя
    await db.run('DELETE FROM kpi_records WHERE user_id = ?', [userIdToDelete]);
    
    // 2. Удаляем настройки KPI по умолчанию
    await db.run('DELETE FROM user_kpi_defaults WHERE user_id = ?', [userIdToDelete]);
    
    // 3. Удаляем подписки на push-уведомления
    await db.run('DELETE FROM push_subscriptions WHERE user_id = ?', [userIdToDelete]);
    
    // 4. Удаляем уведомления
    await db.run('DELETE FROM notifications WHERE user_id = ?', [userIdToDelete]);

    // 5. Удаляем самого пользователя
    await db.run('DELETE FROM users WHERE id = ?', [userIdToDelete]);

    console.log(`✅ Пользователь ID ${userIdToDelete} успешно удален пользователем ${req.user.username}`);
    res.json({ success: true, message: 'Пользователь успешно удален' });

  } catch (error) {
    console.error('❌ Ошибка удаления пользователя:', error);
    res.status(500).json({ error: error.message });
  }
});

// Сбросить пароль
router.put('/:id/reset-password', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { newPassword } = req.body;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Обновить настройки оповещений
router.put('/:id/notifications', authenticateToken, async (req, res) => {
  try {
    // Пользователь может менять только свои настройки
    if (req.user.id !== parseInt(req.params.id) && !['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { notification_time, notifications_enabled } = req.body;
    
    await db.run(
      'UPDATE users SET notification_time = ?, notifications_enabled = ? WHERE id = ?',
      [notification_time || '09:00', notifications_enabled ? 1 : 0, req.params.id]
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;