module.exports = {
  apps: [
    {
      name: 'kpi-backend',
      script: './backend/server.js',
      cwd: 'C:\\Users\\User\\Desktop\\kpi-app',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
        JWT_SECRET: 'your-secret-key-change-this-in-production',
        DB_PATH: './database/db.sqlite'
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    },
    {
      name: 'kpi-frontend',
      script: 'serve',
      args: 'frontend/build -l 3000 -s',
      cwd: 'C:\\Users\\User\\Desktop\\kpi-app',
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production'
      },
      error_file: './logs/frontend-error.log',
      out_file: './logs/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
};