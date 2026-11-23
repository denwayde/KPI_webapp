import express from 'express';
import * as webpush from 'web-push'; // Используем * as для совместимости с ESM
import { db } from '../database/init.js';
import { authenticateToken } from '../middleware/auth.js';
import dotenv from 'dotenv';
dotenv.config(); // Загружаем переменные из .env

const router = express.Router();

// Инициализация VAPID один раз при старте
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

// 1. Сохранение подписки устройства пользователя
router.post('/subscribe', authenticateToken, async (req, res) => {
  try {
    const { endpoint, keys } = req.body;
    await db.run(
      `INSERT OR REPLACE INTO push_subscriptions (user_id, endpoint, p256dh, auth) 
       VALUES (?, ?, ?, ?)`,
      [req.user.id, endpoint, keys.p256dh, keys.auth]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка сохранения подписки:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Тестовая отправка уведомления самому себе
router.post('/test', authenticateToken, async (req, res) => {
  try {
    const subscriptions = await db.all(
      'SELECT * FROM push_subscriptions WHERE user_id = ?', 
      [req.user.id]
    );

    if (subscriptions.length === 0) {
      return res.status(400).json({ error: 'Нет активных подписок. Сначала нажмите "Включить уведомления"' });
    }

    const payload = JSON.stringify({
      title: '🔔 KPI System — ТЕСТ',
      body: 'Если ты это видишь, Push-уведомления работают! 🚀',
      icon: '/logo192.png'
    });

    let sentCount = 0;
    for (const sub of subscriptions) {
      const pushSubscription = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } };
      try {
        await webpush.sendNotification(pushSubscription, payload);
        sentCount++;
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          // Подписка устарела (пользователь очистил данные браузера), удаляем из БД
          await db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', [sub.endpoint]);
        } else {
          console.error('Ошибка отправки push:', err);
        }
      }
    }

    res.json({ success: true, sent: sentCount });
  } catch (error) {
    console.error('Ошибка тестовой отправки:', error);
    res.status(500).json({ error: error.message });
  }
});

// ВРЕМЕННЫЙ ТЕСТОВЫЙ РОУТ
router.get('/trigger-test', async (req, res) => {
  try {
    const subscriptions = await db.all('SELECT * FROM push_subscriptions');
    console.log('📋 Найдено подписок:', subscriptions.length);
    
    if (subscriptions.length === 0) {
      return res.json({ error: 'Нет подписок в БД' });
    }

    const payload = JSON.stringify({
      title: '🔔 ТЕСТ',
      body: 'Если видишь это — push работает!',
      icon: '/logo192.png'
    });

    for (const sub of subscriptions) {
      const pushSub = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } };
      try {
        await webpush.sendNotification(pushSub, payload);
        console.log('✅ Отправлено на:', sub.endpoint.substring(0, 50));
      } catch (err) {
        console.error('❌ Ошибка отправки:', err.statusCode, err.body?.substring(0, 200));
        if (err.statusCode === 410 || err.statusCode === 404) {
          await db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', [sub.endpoint]);
          console.log('🗑️ Удалена мертвая подписка');
        }
      }
    }

    res.json({ success: true, sent: subscriptions.length });
  } catch (error) {
    console.error('💥 Ошибка:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;