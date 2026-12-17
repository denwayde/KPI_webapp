// ==========================================
// Одноразовый скрипт исправления данных после бага с группами
// ==========================================
// Что исправляет:
// 1. Создает суперадмину собственную группу, если ее нет
//    (раньше у суперадмина могло не быть группы и его KPI сохранялись с group_id = NULL).
// 2. Переносит KPI суперадмина без группы (group_id IS NULL) в его группу —
//    теперь пользователи его группы будут их видеть.
// 3. Находит фантомные группы от старого бага (admin_id IS NULL, имя "Группа ..."),
//    переносит их пользователей и KPI в группу суперадмина и удаляет их.
//    Если в фантомной группе обнаружен админ — просто восстанавливает ему группу.
//
// Запуск из папки backend:  node fix-groups.js
// ==========================================

import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import fs from 'fs';

async function fixGroups() {
  const dbPath = './database/db.sqlite';

  if (!fs.existsSync(dbPath)) {
    console.error('❌ База данных не найдена: ' + dbPath);
    console.error('   Запустите скрипт из папки backend (рядом с папкой database).');
    process.exit(1);
  }

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  console.log('🔧 Исправление групп и видимости KPI...\n');

  // 1. Суперадмин
  const superadmin = await db.get(
    "SELECT id, username, group_id FROM users WHERE role = 'superadmin' ORDER BY id LIMIT 1"
  );
  if (!superadmin) {
    console.error('❌ Суперадмин не найден');
    await db.close();
    process.exit(1);
  }
  console.log(`👑 Суперадмин: ${superadmin.username} (id=${superadmin.id})`);

  // 2. Целевая группа суперадмина
  let targetGroupId = superadmin.group_id;
  if (!targetGroupId) {
    const res = await db.run(
      'INSERT INTO groups (name, admin_id) VALUES (?, ?)',
      [`Группа ${superadmin.username}`, superadmin.id]
    );
    targetGroupId = res.lastID;
    await db.run('UPDATE users SET group_id = ? WHERE id = ?', [targetGroupId, superadmin.id]);
    console.log(`✅ Создана группа суперадмина "Группа ${superadmin.username}" (id=${targetGroupId})`);
  } else {
    console.log(`✅ У суперадмина уже есть группа (id=${targetGroupId})`);
  }

  let movedUsers = 0;
  let movedKpi = 0;
  let deletedGroups = 0;

  // 3. Фантомные группы от старого бага: admin_id IS NULL AND имя "Группа ..."
  const phantomGroups = await db.all(
    "SELECT id, name FROM groups WHERE admin_id IS NULL AND name LIKE 'Группа %'"
  );
  console.log(`\n🔍 Фантомных групп найдено: ${phantomGroups.length}`);

  for (const g of phantomGroups) {
    const members = await db.all('SELECT id, username, role FROM users WHERE group_id = ?', [g.id]);
    const adminMember = members.find(m => m.role === 'admin');

    if (adminMember) {
      // Это группа админа с потерянной связью — восстанавливаем владельца
      await db.run('UPDATE groups SET admin_id = ? WHERE id = ?', [adminMember.id, g.id]);
      console.log(`  🛠  Группа "${g.name}" (id=${g.id}): восстановлен владелец ${adminMember.username} (id=${adminMember.id})`);
      continue;
    }

    // Пользователей — в группу суперадмина
    for (const m of members) {
      await db.run('UPDATE users SET group_id = ? WHERE id = ?', [targetGroupId, m.id]);
      movedUsers++;
      console.log(`  👤 ${m.username} (${m.role}) → группа суперадмина (id=${targetGroupId})`);
    }

    // KPI группы — тоже в группу суперадмина
    const kpiInGroup = await db.get('SELECT COUNT(*) as c FROM kpi WHERE group_id = ?', [g.id]);
    if (kpiInGroup.c > 0) {
      await db.run('UPDATE kpi SET group_id = ? WHERE group_id = ?', [targetGroupId, g.id]);
      movedKpi += kpiInGroup.c;
      console.log(`  📊 KPI перенесено: ${kpiInGroup.c} → группа суперадмина (id=${targetGroupId})`);
    }

    await db.run('DELETE FROM groups WHERE id = ?', [g.id]);
    deletedGroups++;
    console.log(`  🗑  Фантомная группа "${g.name}" (id=${g.id}) удалена`);
  }

  // 4. KPI суперадмина без группы → в его группу
  const orphanKpi = await db.get(
    'SELECT COUNT(*) as c FROM kpi WHERE group_id IS NULL AND created_by = ?',
    [superadmin.id]
  );
  if (orphanKpi.c > 0) {
    await db.run(
      'UPDATE kpi SET group_id = ? WHERE group_id IS NULL AND created_by = ?',
      [targetGroupId, superadmin.id]
    );
    movedKpi += orphanKpi.c;
    console.log(`\n📊 KPI суперадмина без группы перенесены в его группу: ${orphanKpi.c} шт.`);
  }

  // 5. Пользователи без группы (кроме суперадмина) → в группу суперадмина
  const orphanUsers = await db.all(
    "SELECT id, username, role FROM users WHERE group_id IS NULL AND role != 'superadmin'"
  );
  for (const u of orphanUsers) {
    await db.run('UPDATE users SET group_id = ? WHERE id = ?', [targetGroupId, u.id]);
    movedUsers++;
    console.log(`👤 ${u.username} (${u.role}) был без группы → группа суперадмина (id=${targetGroupId})`);
  }

  // Итоги
  console.log('\n📊 Итоги:');
  console.log(`   Пользователей перенесено: ${movedUsers}`);
  console.log(`   KPI перенесено: ${movedKpi}`);
  console.log(`   Фантомных групп удалено: ${deletedGroups}`);

  console.log('\n👥 Пользователи:');
  console.table(await db.all('SELECT id, username, role, group_id FROM users ORDER BY id'));

  console.log('📊 Активные KPI:');
  console.table(await db.all('SELECT id, name, group_id, created_by FROM kpi WHERE is_active = 1'));

  console.log('📊 Группы:');
  console.table(await db.all('SELECT id, name, admin_id FROM groups ORDER BY id'));

  await db.close();
  console.log('✅ Готово. Перезапустите backend: pm2 restart all');
}

fixGroups().catch(err => {
  console.error('❌ Ошибка:', err);
  process.exit(1);
});
