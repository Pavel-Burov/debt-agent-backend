const io = require('socket.io-client');

// Конфигурация - ЗАМЕНИТЕ ЭТИ ЗНАЧЕНИЯ
const SERVER_URL = 'http://localhost:3001';
const ORDER_ID = process.argv[2] || 'test-order-id';
const EMAIL = process.argv[3] || 'test@example.com';

console.log('🧪 Простой тест WebSocket саппорта\n');
console.log('Сервер:', SERVER_URL);
console.log('Order ID:', ORDER_ID);
console.log('Email:', EMAIL);
console.log('─────────────────────────────────────\n');

// Создаем подключение пользователя
const socket = io(SERVER_URL);

socket.on('connect', () => {
  console.log('✅ Подключено к серверу');
  console.log('   Socket ID:', socket.id);
  
  // Присоединяемся к чату
  console.log('\n📥 Присоединение к чату заказа...');
  socket.emit('user:join', {
    orderId: ORDER_ID,
    email: EMAIL
  });
});

socket.on('chat:joined', (data) => {
  console.log('✅ Успешно присоединились к чату');
  console.log('   Order ID:', data.orderId);
  console.log('   История сообщений:', data.messages?.length || 0);
  
  if (data.messages && data.messages.length > 0) {
    console.log('\n📜 Последние сообщения:');
    data.messages.slice(-3).forEach((msg, i) => {
      const from = msg.isFromUser ? '👤 Пользователь' : '👨‍💼 Агент';
      console.log(`   ${i + 1}. ${from}: ${msg.message}`);
    });
  }
  
  // Отправляем тестовое сообщение
  console.log('\n📤 Отправка тестового сообщения...');
  socket.emit('user:message', {
    message: `Тестовое сообщение от пользователя в ${new Date().toLocaleTimeString()}`
  });
});

socket.on('message:sent', (data) => {
  console.log('✅ Сообщение отправлено');
  console.log('   Текст:', data.message);
  console.log('   Время:', new Date(data.timestamp).toLocaleTimeString());
  
  console.log('\n⏳ Ожидание ответа от агента (10 сек)...');
});

socket.on('agent:message', (data) => {
  console.log('\n✅ Получен ответ от агента!');
  console.log('   Агент:', data.agent?.name || 'Unknown');
  console.log('   Сообщение:', data.message);
  console.log('   Время:', new Date(data.timestamp).toLocaleTimeString());
  
  console.log('\n✅ Тест успешно завершен!');
  socket.disconnect();
  process.exit(0);
});

socket.on('error', (error) => {
  console.error('\n❌ Ошибка:', error.message || error);
  socket.disconnect();
  process.exit(1);
});

socket.on('connect_error', (error) => {
  console.error('\n❌ Ошибка подключения:', error.message);
  console.log('\n💡 Проверьте:');
  console.log('   1. Сервер запущен на', SERVER_URL);
  console.log('   2. Порт доступен');
  console.log('   3. CORS настроен правильно');
  process.exit(1);
});

socket.on('disconnect', () => {
  console.log('\n🔌 Отключено от сервера');
});

// Таймаут на случай если ничего не происходит
setTimeout(() => {
  console.log('\n⏱️ Таймаут теста (10 секунд)');
  console.log('\n💡 Возможные причины:');
  console.log('   1. Заказ не найден (неверный ORDER_ID)');
  console.log('   2. Email не совпадает с заказом');
  console.log('   3. Агент не подключен для ответа');
  socket.disconnect();
  process.exit(0);
}, 10000);

console.log('Запуск теста...\n');
