self.addEventListener('push', function (event) {
  console.log('[SW] push-событие получено', event);

  let title = 'KPI System';
  let options = {
    body: 'Тест из Service Worker',
    icon: '/logo192.png',
    badge: '/logo192.png',
    vibrate: [100, 50, 100],
  };

  if (event.data) {
    try {
      const data = event.data.json();
      title = data.title || title;
      options.body = data.body || options.body;
      options.icon = data.icon || options.icon;
    } catch (e) {
      options.body = event.data.text();
    }
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});