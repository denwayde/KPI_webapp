import { db } from '../database/init.js';

export async function sendDailyReminder() {
  const users = await db.all('SELECT id, username FROM users WHERE role = "user"');
  const today = new Date().toISOString().split('T')[0];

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

export async function checkCompetition() {
  const usersWithCompetition = await db.all(
    'SELECT id FROM users WHERE competition_mode = 1'
  );

  const today = new Date().toISOString().split('T')[0];

  for (const user of usersWithCompetition) {
    const ranking = await db.all(`
      SELECT u.id, u.username,
        SUM(
          CASE 
            WHEN k.type = 'boolean' THEN kr.completed * k.coefficient
            ELSE (kr.value / k.max_value) * k.coefficient
          END
        ) as total_score
      FROM users u
      LEFT JOIN kpi_records kr ON u.id = kr.user_id AND kr.date = ?
      LEFT JOIN kpi k ON kr.kpi_id = k.id
      WHERE u.role = 'user'
      GROUP BY u.id
      ORDER BY total_score DESC
    `, [today]);

    const userIndex = ranking.findIndex(r => r.id === user.id);
    
    if (userIndex > 0) {
      const previousUser = ranking[userIndex - 1];
      const currentUser = ranking[userIndex];
      const scoreDiff = previousUser.total_score - currentUser.total_score;

      if (scoreDiff < 10) { // Если разница меньше 10 очков
        await db.run(
          'INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)',
          [
            previousUser.id,
            `${currentUser.username} догоняет вас! Разница всего ${scoreDiff.toFixed(2)} очков.`,
            'competition'
          ]
        );
      }
    }
  }
}