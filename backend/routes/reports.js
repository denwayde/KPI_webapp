import express from 'express';
import ExcelJS from 'exceljs';
import { db } from '../database/init.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Скачать отчет в Excel
router.get('/excel', authenticateToken, async (req, res) => {
  try {
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { start_date, end_date, group_id } = req.query;

    let query = `
      SELECT 
        u.username,
        k.name as kpi_name,
        k.coefficient,
        kr.value,
        kr.completed,
        kr.date
      FROM kpi_records kr
      JOIN users u ON kr.user_id = u.id
      JOIN kpi k ON kr.kpi_id = k.id
      WHERE kr.date BETWEEN ? AND ?
    `;
    let params = [start_date, end_date];

    if (req.user.role === 'admin') {
      query += ' AND k.group_id = (SELECT group_id FROM users WHERE id = ?)';
      params.push(req.user.id);
    } else if (group_id) {
      query += ' AND k.group_id = ?';
      params.push(group_id);
    }

    query += ' ORDER BY u.username, kr.date';

    const records = await db.all(query, params);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('KPI Report');

    worksheet.columns = [
      { header: 'Пользователь', key: 'username', width: 20 },
      { header: 'KPI', key: 'kpi_name', width: 30 },
      { header: 'Коэффициент', key: 'coefficient', width: 15 },
      { header: 'Значение', key: 'value', width: 15 },
      { header: 'Выполнено', key: 'completed', width: 15 },
      { header: 'Дата', key: 'date', width: 15 }
    ];

    records.forEach(record => {
      worksheet.addRow({
        username: record.username,
        kpi_name: record.kpi_name,
        coefficient: record.coefficient,
        value: record.value,
        completed: record.completed ? 'Да' : 'Нет',
        date: record.date
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=kpi-report-${start_date}-to-${end_date}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;