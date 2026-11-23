import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';

let db;

export async function initDatabase() {
  db = await open({
    filename: './database/db.sqlite',
    driver: sqlite3.Database
  });

  // Таблица групп
  await db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      admin_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES users(id)
    )
  `);

  await db.exec(`
  CREATE TABLE IF NOT EXISTS push_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    endpoint TEXT UNIQUE,
    p256dh TEXT,
    auth TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

  // Таблица пользователей - добавлены роли user и manager, поле notification_time
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('superadmin', 'admin', 'manager', 'user')),
      group_id INTEGER,
      notification_time TEXT DEFAULT '09:00',
      notifications_enabled INTEGER DEFAULT 0,
      theme TEXT DEFAULT 'light',
      competition_mode INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES groups(id)
    )
  `);

  // Таблица KPI
  await db.exec(`
    CREATE TABLE IF NOT EXISTS kpi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      coefficient REAL NOT NULL,
      type TEXT CHECK(type IN ('number', 'boolean')),
      max_value REAL,
      end_date DATE,
      is_active INTEGER DEFAULT 1,
      group_id INTEGER,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES groups(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Остальные таблицы
  await db.exec(`
    CREATE TABLE IF NOT EXISTS user_kpi_defaults (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      kpi_id INTEGER NOT NULL,
      default_value REAL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (kpi_id) REFERENCES kpi(id),
      UNIQUE(user_id, kpi_id)
    )
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS kpi_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      kpi_id INTEGER NOT NULL,
      value REAL,
      completed INTEGER DEFAULT 0,
      date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (kpi_id) REFERENCES kpi(id),
      UNIQUE(user_id, kpi_id, date)
    )
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Создание суперадмина по умолчанию
  const superadminExists = await db.get("SELECT * FROM users WHERE role = 'superadmin'");
  if (!superadminExists) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await db.run(
      "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
      ['superadmin', hashedPassword, 'superadmin']
    );
  }

  console.log('Database initialized successfully');
}

export { db };