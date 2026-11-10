import express from 'express';
import { db } from '../database/init.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Вспомогательная функция: получить или создать группу
async function getOrCreateGroup(userId) {
  const user = await db.get('SELECT group_id, role FROM users WHERE id = ?', [userId]);
  
  if (!user) throw new Error('User not found');
  
  if (user.group_id) {
    return user.group_id;
  }

  // Создаём новую группу
  const groupResult = await db.run(
    'INSERT INTO groups (name, admin_id) VALUES (?, ?)',
    [`Группа пользователя ${userId}`, userId]
  );
  
  const newGroupId = groupResult.lastID;
  await db.run('UPDATE users SET group_id = ? WHERE id = ?', [newGroupId, userId]);
  
  return newGroupId;
}

// Получить все активные KPI
// Получить все активные KPI
// Получить все активные KPI
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = `
      SELECT * FROM kpi 
      WHERE is_active = 1 
      AND (end_date IS NULL OR end_date >= date('now'))
    `;
    let params = [];

    if (req.user.role === 'superadmin') {
      if (req.query.group_id) {
        // Суперадмин смотрит KPI конкретной группы
        query += ' AND group_id = ?';
        params.push(req.query.group_id);
      } else {
        // Суперадмин без group_id — видит только свои KPI
        query += ' AND created_by = ?';
        params.push(req.user.id);
      }
    } else if (req.user.role === 'admin' || req.user.role === 'manager') {
      const groupId = await getOrCreateGroup(req.user.id);
      query += ' AND group_id = ?';
      params.push(groupId);
    } else if (req.user.role === 'user') {
      const user = await db.get('SELECT group_id FROM users WHERE id = ?', [req.user.id]);
      if (user && user.group_id) {
        query += ' AND group_id = ?';
        params.push(user.group_id);
      } else {
        query += ' AND 1 = 0';
      }
    }

    query += ' ORDER BY created_at DESC';

    const kpis = await db.all(query, params);
    console.log('📊 KPI query:', query, 'params:', params, 'result:', kpis.length);
    res.json(kpis);
  } catch (error) {
    console.error('❌ Error getting KPI:', error);
    res.status(500).json({ error: error.message });
  }
});

// Создать KPI
router.post('/', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name, coefficient, type, max_value, end_date, group_id } = req.body;
    
    if (!name || !coefficient || !type) {
      return res.status(400).json({ error: 'Name, coefficient and type are required' });
    }

    let targetGroupId = group_id;
    
    if (req.user.role === 'admin' || req.user.role === 'manager') {
      targetGroupId = await getOrCreateGroup(req.user.id);
    } else if (req.user.role === 'user') {
      return res.status(403).json({ error: 'Users cannot create KPI' });
    }

    const result = await db.run(
      `INSERT INTO kpi (name, coefficient, type, max_value, end_date, group_id, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, parseFloat(coefficient), type, max_value ? parseFloat(max_value) : null, end_date || null, targetGroupId, req.user.id]
    );

    console.log('✅ KPI создан:', { id: result.lastID, name, group_id: targetGroupId });
    res.json({ id: result.lastID, name, coefficient: parseFloat(coefficient), type, max_value, end_date, group_id: targetGroupId });
  } catch (error) {
    console.error('❌ Error creating KPI:', error);
    res.status(500).json({ error: error.message });
  }
});

// Обновить KPI
// Обновить KPI
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name, coefficient, type, max_value, end_date } = req.body;
    
    // is_active не трогаем — оставляем как есть в БД
    await db.run(
      `UPDATE kpi SET name = ?, coefficient = ?, type = ?, max_value = ?, 
       end_date = ? WHERE id = ?`,
      [name, coefficient, type, max_value, end_date, req.params.id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('❌ Error updating KPI:', error);
    res.status(500).json({ error: error.message });
  }
});

// Получить список групп для суперадмина (с рейтингами)
router.get('/groups-ranking', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const groups = await db.all(`
      SELECT 
        g.id,
        g.name,
        g.admin_id,
        u.username as admin_name,
        (SELECT COUNT(*) FROM users WHERE group_id = g.id) as user_count
      FROM groups g
      LEFT JOIN users u ON g.admin_id = u.id
      ORDER BY g.name
    `);

    // Добавим "Моя группа" для суперадмина
    const myGroupKPIs = await db.all(
      'SELECT COUNT(*) as count FROM kpi WHERE created_by = ? AND is_active = 1',
      [req.user.id]
    );

    const myGroupUsers = await db.all(
      'SELECT COUNT(*) as count FROM users WHERE group_id IN (SELECT group_id FROM users WHERE id = ?) AND id != ?',
      [req.user.id, req.user.id]
    );

    const result = [
      {
        id: 'my',
        name: '👑 Моя группа',
        admin_name: req.user.username,
        user_count: myGroupUsers[0]?.count || 0,
        kpi_count: myGroupKPIs[0]?.count || 0,
        is_my: true
      },
      ...groups.map(g => ({ ...g, is_my: false }))
    ];

    res.json(result);
  } catch (error) {
    console.error('❌ Error getting groups:', error);
    res.status(500).json({ error: error.message });
  }
});

// Получить рейтинг по конкретной группе (для суперадмина)
router.get('/ranking-by-group', authenticateToken, async (req, res) => {
  try {
    const { date, group_id, is_my } = req.query;
    
    let query = `
      SELECT 
        u.id,
        u.username,
        u.role,
        COALESCE(SUM(
          CASE 
            WHEN k.type = 'boolean' THEN 
              CASE WHEN kr.completed = 1 THEN k.coefficient ELSE 0 END
            ELSE 
              kr.value * k.coefficient
          END
        ), 0) as total_score
      FROM users u
      LEFT JOIN kpi_records kr ON u.id = kr.user_id AND kr.date = ?
      LEFT JOIN kpi k ON kr.kpi_id = k.id
      WHERE u.role IN ('user', 'admin', 'manager')
    `;
    let params = [date];

    if (is_my === 'true') {
      // Рейтинг "моей группы" суперадмина — только те, кто в той же группе что и суперадмин
      query += ' AND u.group_id = (SELECT group_id FROM users WHERE id = ?)';
      params.push(req.user.id);
    } else if (group_id) {
      query += ' AND u.group_id = ?';
      params.push(group_id);
    } else {
      return res.status(400).json({ error: 'group_id or is_my required' });
    }

    query += ' GROUP BY u.id ORDER BY total_score DESC';

    const ranking = await db.all(query, params);
    res.json(ranking);
  } catch (error) {
    console.error('❌ Error getting ranking by group:', error);
    res.status(500).json({ error: error.message });
  }
});

// Удалить KPI (только superadmin и admin)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Only superadmin and admin can delete KPI' });
    }

    await db.run('UPDATE kpi SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Установить дату окончания
router.put('/set-end-date/all', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { end_date, group_id } = req.body;
    
    let query = 'UPDATE kpi SET end_date = ? WHERE is_active = 1';
    let params = [end_date];

    if (req.user.role === 'admin') {
      const groupId = await getOrCreateGroup(req.user.id);
      query += ' AND group_id = ?';
      params.push(groupId);
    } else if (group_id) {
      query += ' AND group_id = ?';
      params.push(group_id);
    }

    await db.run(query, params);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Получить записи KPI пользователя
router.get('/records', authenticateToken, async (req, res) => {
  try {
    const { date } = req.query;
    const records = await db.all(
      `SELECT kr.*, k.name, k.coefficient, k.type, k.max_value 
       FROM kpi_records kr
       JOIN kpi k ON kr.kpi_id = k.id
       WHERE kr.user_id = ? AND kr.date = ?`,
      [req.user.id, date]
    );
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Сохранить запись KPI
router.post('/records', authenticateToken, async (req, res) => {
  try {
    const { kpi_id, value, completed, date } = req.body;
    
    await db.run(
      `INSERT OR REPLACE INTO kpi_records (user_id, kpi_id, value, completed, date)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, kpi_id, value, completed ? 1 : 0, date]
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Получить значения по умолчанию
router.get('/defaults', authenticateToken, async (req, res) => {
  try {
    const defaults = await db.all(
      `SELECT ukd.*, k.name, k.type, k.max_value 
       FROM user_kpi_defaults ukd
       JOIN kpi k ON ukd.kpi_id = k.id
       WHERE ukd.user_id = ?`,
      [req.user.id]
    );
    res.json(defaults);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Сохранить значение по умолчанию
router.post('/defaults', authenticateToken, async (req, res) => {
  try {
    const { kpi_id, default_value } = req.body;
    
    await db.run(
      `INSERT OR REPLACE INTO user_kpi_defaults (user_id, kpi_id, default_value)
       VALUES (?, ?, ?)`,
      [req.user.id, kpi_id, default_value]
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Получить рейтинг (включая admin и manager той же группы)
router.get('/ranking', authenticateToken, async (req, res) => {
  try {
    const { date, group_id } = req.query;
    
    let query = `
      SELECT 
        u.id,
        u.username,
        u.role,
        COALESCE(SUM(
          CASE 
            WHEN k.type = 'boolean' THEN 
              CASE WHEN kr.completed = 1 THEN k.coefficient ELSE 0 END
            ELSE 
              kr.value * k.coefficient
          END
        ), 0) as total_score
      FROM users u
      LEFT JOIN kpi_records kr ON u.id = kr.user_id AND kr.date = ?
      LEFT JOIN kpi k ON kr.kpi_id = k.id
      WHERE u.role IN ('user', 'admin', 'manager')
    `;
    let params = [date];

    if (req.user.role === 'admin' || req.user.role === 'manager') {
      const groupId = await getOrCreateGroup(req.user.id);
      query += ' AND u.group_id = ?';
      params.push(groupId);
    } else if (req.user.role === 'user') {
      const user = await db.get('SELECT group_id FROM users WHERE id = ?', [req.user.id]);
      if (user && user.group_id) {
        query += ' AND u.group_id = ?';
        params.push(user.group_id);
      } else {
        query += ' AND 1 = 0';
      }
    } else if (req.user.role === 'superadmin' && group_id) {
      query += ' AND u.group_id = ?';
      params.push(group_id);
    }

    query += ' GROUP BY u.id ORDER BY total_score DESC';

    const ranking = await db.all(query, params);
    res.json(ranking);
  } catch (error) {
    console.error('❌ Error getting ranking:', error);
    res.status(500).json({ error: error.message });
  }
});

// Получить скорость
router.get('/speed/:userId', authenticateToken, async (req, res) => {
  try {
    const speed = await db.all(`
      SELECT 
        k.name,
        COUNT(*) as total_records,
        AVG(
          CASE 
            WHEN k.type = 'boolean' THEN kr.completed
            ELSE kr.value
          END
        ) as avg_speed
      FROM kpi_records kr
      JOIN kpi k ON kr.kpi_id = k.id
      WHERE kr.user_id = ?
      GROUP BY k.id
    `, [req.params.userId]);

    res.json(speed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;