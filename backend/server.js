import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import authRoutes from './routes/auth.js';
import kpiRoutes from './routes/kpi.js';
import userRoutes from './routes/users.js';
import reportRoutes from './routes/reports.js';
import groupRoutes from './routes/groups.js'; // Новый роут
import { initDatabase } from './database/init.js';
import { startScheduler } from './services/scheduler.js';
import notificationRoutes from './routes/notifications.js';
import pushRoutes from './routes/push.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ['http://localhost:3000', 'https://kpitrack.ru:8443'], // Добавь localhost
  credentials: true
}));
app.use(express.json());
app.use('/api/notifications', notificationRoutes);
app.use('/api/push', pushRoutes);

// Инициализация базы данных
initDatabase();

// Запуск планировщика задач
startScheduler();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/kpi', kpiRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/groups', groupRoutes); // Новый роут

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});