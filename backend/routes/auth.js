import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../database/init.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Логин
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        notification_time: user.notification_time || '09:00',
        notifications_enabled: user.notifications_enabled === 1,
        theme: user.theme,
        competition_mode: user.competition_mode
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Получить текущего пользователя
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await db.get(
      'SELECT id, username, role, group_id, notification_time, notifications_enabled, theme, competition_mode FROM users WHERE id = ?',
      [req.user.id]
    );
    
    if (user) {
      user.notifications_enabled = user.notifications_enabled === 1;
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Обновить тему
router.put('/theme', authenticateToken, async (req, res) => {
  try {
    const { theme } = req.body;
    await db.run('UPDATE users SET theme = ? WHERE id = ?', [theme, req.user.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Переключить режим соревнований
router.put('/competition-mode', authenticateToken, async (req, res) => {
  try {
    const { enabled } = req.body;
    await db.run(
      'UPDATE users SET competition_mode = ? WHERE id = ?',
      [enabled ? 1 : 0, req.user.id]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Смена собственного пароля (пользователь меняет пароль, выданный администратором)
router.put('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Введите текущий и новый пароль' });
    }

    if (String(newPassword).length < 4) {
      return res.status(400).json({ error: 'Новый пароль должен содержать минимум 4 символа' });
    }

    if (String(newPassword) === String(currentPassword)) {
      return res.status(400).json({ error: 'Новый пароль совпадает с текущим' });
    }

    const user = await db.get('SELECT id, password FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const validPassword = await bcrypt.compare(currentPassword, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Текущий пароль указан неверно' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user.id]);

    console.log(`🔑 Пользователь ${req.user.username} изменил свой пароль`);
    res.json({ success: true, message: 'Пароль успешно изменён' });
  } catch (error) {
    console.error('❌ Ошибка смены пароля:', error);
    res.status(500).json({ error: error.message });
  }
});

// Обновить настройки оповещений (для текущего пользователя)
router.put('/notifications', authenticateToken, async (req, res) => {
  try {
    const { notification_time, notifications_enabled } = req.body;
    
    await db.run(
      'UPDATE users SET notification_time = ?, notifications_enabled = ? WHERE id = ?',
      [notification_time || '09:00', notifications_enabled ? 1 : 0, req.user.id]
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;