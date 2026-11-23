const webpush = require('web-push');

const vapidKeys = webpush.generateVAPIDKeys();

console.log('=== VAPID КЛЮЧИ ===');
console.log('PUBLIC_KEY:');
console.log(vapidKeys.publicKey);
console.log('');
console.log('PRIVATE_KEY:');
console.log(vapidKeys.privateKey);
console.log('===================');