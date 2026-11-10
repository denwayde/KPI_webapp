import express from 'express';
import { db } from '../database/init.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Получить все группы с информацией об админе
router.get('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const groups = await db.all(`
      SELECT 
        g.id,
        g.name,
        g.admin_id,
        g.created_at,
        u.username as admin_name,
        (SELECT COUNT(*) FROM users WHERE group_id = g.id AND role = 'user') as user_count,
        (SELECT COUNT(*) FROM kpi WHERE group_id = g.id AND is_active = 1) as kpi_count
      FROM groups g
      LEFT JOIN users u ON g.admin_id = u.id
      ORDER BY g.created_at DESC
    `);

    res.json(groups);
  } catch (error) {
    console.error('❌ Error getting groups:', error);
    res.status(500).json({ error: error.message });
  }
});

// Получить только список админов (для переключения)
router.get('/admins', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const admins = await db.all(`
      SELECT 
        u.id,
        u.username,
        u.created_at,
        g.id as group_id,
        g.name as group_name,
        (SELECT COUNT(*) FROM users WHERE group_id = g.id AND role = 'user') as user_count,
        (SELECT COUNT(*) FROM kpi WHERE group_id = g.id AND is_active = 1) as kpi_count
      FROM users u
      LEFT JOIN groups g ON u.id = g.admin_id
      WHERE u.role = 'admin'
      ORDER BY u.created_at DESC
    `);

    res.json(admins);
  } catch (error) {
    console.error('❌ Error getting admins:', error);
    res.status(500).json({ error: error.message });
  }
});

// Создать группу
router.post('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name, admin_id } = req.body;
    const result = await db.run(
      'INSERT INTO groups (name, admin_id) VALUES (?, ?)',
      [name, admin_id]
    );

    res.json({ id: result.lastID, name, admin_id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Обновить группу
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name } = req.body;
    await db.run('UPDATE groups SET name = ? WHERE id = ?', [name, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Удалить группу
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    await db.run('DELETE FROM groups WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Статистика группы
router.get('/:id/stats', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const groupId = req.params.id;
    
    const stats = await db.get(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE group_id = ?) as total_users,
        (SELECT COUNT(*) FROM kpi WHERE group_id = ? AND is_active = 1) as active_kpi,
        (SELECT COUNT(*) FROM kpi_records kr 
         JOIN kpi k ON kr.kpi_id = k.id 
         WHERE k.group_id = ? AND kr.date = date('now')) as today_records
    `, [groupId, groupId, groupId]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Получить информацию о суперадмине (его группа, пользователи, KPI)
router.get('/superadmin-info', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const superadmin = await db.get('SELECT group_id FROM users WHERE id = ?', [req.user.id]);
    
    let userCount = 0;
    let kpiCount = 0;
    
    if (superadmin && superadmin.group_id) {
      const userResult = await db.get(
        'SELECT COUNT(*) as count FROM users WHERE group_id = ? AND id != ?',
        [superadmin.group_id, req.user.id]
      );
      userCount = userResult?.count || 0;
      
      const kpiResult = await db.get(
        'SELECT COUNT(*) as count FROM kpi WHERE group_id = ? AND is_active = 1',
        [superadmin.group_id]
      );
      kpiCount = kpiResult?.count || 0;
    } else {
      // Если у суперадмина нет группы, считаем KPI которые он создал
      const kpiResult = await db.get(
        'SELECT COUNT(*) as count FROM kpi WHERE created_by = ? AND is_active = 1',
        [req.user.id]
      );
      kpiCount = kpiResult?.count || 0;
    }

    res.json({
      group_id: superadmin?.group_id || null,
      user_count: userCount,
      kpi_count: kpiCount
    });
  } catch (error) {
    console.error('❌ Error getting superadmin info:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;