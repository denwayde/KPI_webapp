import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function fixDatabase() {
  const db = await open({
    filename: './database/db.sqlite',
    driver: sqlite3.Database
  });

  console.log('🔧 Начинаем исправление базы данных...\n');

  // 1. Проверяем и добавляем колонку group_id в таблицу kpi
  const kpiColumns = await db.all("PRAGMA table_info(kpi)");
  const hasGroupId = kpiColumns.some(col => col.name === 'group_id');
  
  if (!hasGroupId) {
    console.log('➕ Добавляем group_id в таблицу kpi...');
    await db.exec('ALTER TABLE kpi ADD COLUMN group_id INTEGER');
    console.log('✅ group_id добавлен в kpi');
  } else {
    console.log('✅ group_id уже есть в kpi');
  }

  // 2. Проверяем и добавляем колонку created_by в таблицу kpi
  const hasCreatedBy = kpiColumns.some(col => col.name === 'created_by');
  if (!hasCreatedBy) {
    console.log('➕ Добавляем created_by в таблицу kpi...');
    await db.exec('ALTER TABLE kpi ADD COLUMN created_by INTEGER');
    console.log('✅ created_by добавлен в kpi');
  } else {
    console.log('✅ created_by уже есть в kpi');
  }

  // 3. Проверяем и добавляем колонки в таблицу users
  const userColumns = await db.all("PRAGMA table_info(users)");
  
  const neededUserColumns = [
    { name: 'notification_time', default: "'09:00'" },
    { name: 'notifications_enabled', default: '1' },
    { name: 'theme', default: "'light'" },
    { name: 'competition_mode', default: '0' }
  ];

  for (const col of neededUserColumns) {
    const exists = userColumns.some(c => c.name === col.name);
    if (!exists) {
      console.log(`➕ Добавляем ${col.name} в таблицу users...`);
      await db.exec(`ALTER TABLE users ADD COLUMN ${col.name} TEXT DEFAULT ${col.default}`);
      console.log(`✅ ${col.name} добавлен в users`);
    } else {
      console.log(`✅ ${col.name} уже есть в users`);
    }
  }

  // 4. Проверяем CHECK constraint для role
  const tableInfo = await db.all("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'");
  const currentSql = tableInfo[0]?.sql || '';
  
  if (!currentSql.includes("'manager'") || !currentSql.includes("'user'")) {
    console.log('\n⚠️ CHECK constraint для role устарел. Нужно пересоздать таблицу users.');
    console.log('Выполните скрипт migrate.js для полной миграции.\n');
  } else {
    console.log('\n✅ CHECK constraint для role актуален');
  }

  // 5. Проверяем существующие данные
  console.log('\n📊 Текущие пользователи:');
  const users = await db.all('SELECT id, username, role, group_id FROM users');
  console.table(users);

  console.log('\n📊 Текущие KPI:');
  const kpis = await db.all('SELECT id, name, group_id FROM kpi');
  console.table(kpis);

  console.log('\n📊 Текущие группы:');
  const groups = await db.all('SELECT * FROM groups');
  console.table(groups);

  await db.close();
  console.log('\n✅ Миграция завершена!');
}

fixDatabase().catch(console.error);