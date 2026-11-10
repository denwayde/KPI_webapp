import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function migrate() {
  const db = await open({
    filename: './database/db.sqlite',
    driver: sqlite3.Database
  });

  // Проверяем текущую структуру
  const tableInfo = await db.all("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'");
  console.log('Текущая структура users:', tableInfo[0]?.sql);

  // Пересоздаём таблицу с новыми ролями и полями
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('superadmin', 'admin', 'manager', 'user')),
      group_id INTEGER,
      notification_time TEXT DEFAULT '09:00',
      notifications_enabled INTEGER DEFAULT 1,
      theme TEXT DEFAULT 'light',
      competition_mode INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES groups(id)
    )
  `);

  // Копируем данные
  try {
    await db.exec(`
      INSERT INTO users_new (id, username, password, role, group_id, notification_time, notifications_enabled, theme, competition_mode, created_at)
      SELECT id, username, password, 
             CASE WHEN role = 'user' THEN 'manager' ELSE role END,
             group_id, 
             COALESCE(notification_time, '09:00'),
             COALESCE(notifications_enabled, 1),
             COALESCE(theme, 'light'),
             COALESCE(competition_mode, 0),
             created_at
      FROM users
    `);
    console.log('✅ Данные скопированы');
  } catch (e) {
    console.log('⚠️ Таблица users_new уже существует или ошибка:', e.message);
  }

  // Заменяем старую таблицу
  await db.exec('DROP TABLE IF EXISTS users');
  await db.exec('ALTER TABLE users_new RENAME TO users');
  
  console.log('✅ Миграция завершена');
  
  // Проверяем результат
  const users = await db.all('SELECT id, username, role, group_id FROM users');
  console.table(users);
  
  await db.close();
}

migrate().catch(console.error);