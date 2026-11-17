module.exports = {
  apps: [{
    name: 'kpi-backend',
    script: './server.js', // <-- Замените app.js на имя вашего главного файла
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    }
  }]
};