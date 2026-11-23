import dotenv from 'dotenv';
dotenv.config(); // ГАРАНТИРОВАННО загружаем переменные из .env

import cron from 'node-cron';
import * as webpush from 'web-push';
import { db } from '../database/init.js';
import { checkCompetition } from './notifications.js';

// Проверка и инициализация VAPID
if (!process.env.VAPID_SUBJECT || !process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
  console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: VAPID ключи не найдены в файле .env!');
  console.error('Проверьте наличие строк VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY и VAPID_SUBJECT в backend/.env');
} else {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
  console.log('✅ VAPID ключи успешно загружены в планировщик');
}

export function startScheduler() {
  // Проверка оповещений каждую минуту
  cron.schedule('* * * * *', async () => {
    await sendDailyReminders();
  });

  // Проверка соревнований каждый час
  cron.schedule('0 * * * *', async () => {
    await checkCompetition();
  });

  console.log('✅ Scheduler started');
}

// ... остальной код функции sendDailyReminders без изменений ...

async function sendDailyReminders() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  console.log(`\n⏰ [SCHEDULER] Проверка в ${currentTime}`);

  // Берем только тех, у кого сейчас время оповещения и оно включено
  const users = await db.all(
    `SELECT id, username, notification_time FROM users 
     WHERE notifications_enabled = 1 AND notification_time = ?`,
    [currentTime]
  );
  
  console.log(`📋 Найдено пользователей для отправки: ${users.length}`);

  if (users.length === 0) {
    return;
  }

  for (const user of users) {
    console.log(`\n👤 Отправка для: ${user.username}`);

    // Создаем запись для колокольчика
    await db.run(
      'INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)',
      [user.id, 'Не забудьте заполнить KPI за сегодня!', 'reminder']
    );

    // Отправляем Push
    const subscriptions = await db.all(
      'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?',
      [user.id]
    );

    if (subscriptions.length > 0) {
      const payload = JSON.stringify({
        title: '⏰ KPI System',
        body: `${user.username}, не забудьте заполнить KPI за сегодня!`,
        icon: '/logo192.png'
      });

      for (const sub of subscriptions) {
        const pushSub = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } };
        try {
          await webpush.sendNotification(pushSub, payload);
          console.log(`   ✅ Push отправлен`);
        } catch (err) {
          console.error(`   ❌ Ошибка: ${err.statusCode}`);
          if (err.statusCode === 410 || err.statusCode === 404) {
            await db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', [sub.endpoint]);
          }
        }
      }
    }
  }
}