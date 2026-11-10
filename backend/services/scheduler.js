import cron from 'node-cron';
import { db } from '../database/init.js';
import { sendDailyReminder, checkCompetition } from './notifications.js';

export function startScheduler() {
  // Проверка оповещений каждую минуту
  cron.schedule('* * * * *', async () => {
    await sendDailyReminders();
  });

  // Проверка соревнований каждый час
  cron.schedule('0 * * * *', async () => {
    await checkCompetition();
  });

  console.log('Scheduler started');
}

async function sendDailyReminders() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const today = now.toISOString().split('T')[0];

  // Получаем всех пользователей с включенными оповещениями и нужным временем
  const users = await db.all(
    `SELECT id, username, notification_time 
     FROM users 
     WHERE notifications_enabled = 1 
     AND notification_time = ?`,
    [currentTime]
  );

  for (const user of users) {
    const existingRecords = await db.get(
      'SELECT COUNT(*) as count FROM kpi_records WHERE user_id = ? AND date = ?',
      [user.id, today]
    );

    if (existingRecords.count === 0) {
      await db.run(
        'INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)',
        [user.id, 'Не забудьте заполнить KPI за сегодня!', 'reminder']
      );
    }
  }
}