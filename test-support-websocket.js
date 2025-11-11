const io = require('socket.io-client');

// Конфигурация
const SERVER_URL = 'http://localhost:3001';
const TEST_ORDER_ID = 'test-order-id'; // Замените на реальный ID заказа
const TEST_EMAIL = 'test@example.com';
const AGENT_TOKEN = 'your-agent-token'; // Замените на реальный токен агента

console.log('🚀 Запуск теста WebSocket для саппорта...\n');

// Тест 1: Подключение пользователя
function testUserConnection() {
  return new Promise((resolve, reject) => {
    console.log('📱 Тест 1: Подключение пользователя');
    
    const userSocket = io(SERVER_URL);
    
    userSocket.on('connect', () => {
      console.log('✅ Пользователь подключен, Socket ID:', userSocket.id);
      
      // Присоединяемся к чату заказа
      userSocket.emit('user:join', {
        orderId: TEST_ORDER_ID,
        email: TEST_EMAIL
      });
    });

    userSocket.on('chat:joined', (data) => {
      console.log('✅ Пользователь присоединился к чату');
      console.log('   Order ID:', data.orderId);
      console.log('   Сообщений в истории:', data.messages?.length || 0);
      
      // Отправляем тестовое сообщение
      console.log('\n📤 Отправка сообщения от пользователя...');
      userSocket.emit('user:message', {
        message: 'Привет! Это тестовое сообщение от пользователя'
      });
    });

    userSocket.on('message:sent', (data) => {
      console.log('✅ Сообщение пользователя отправлено');
      console.log('   Сообщение:', data.message);
      console.log('   Время:', data.timestamp);
      
      // Ждем ответ от агента
      console.log('\n⏳ Ожидание ответа от агента...');
    });

    userSocket.on('agent:message', (data) => {
      console.log('✅ Получено сообщение от агента');
      console.log('   Сообщение:', data.message);
      console.log('   Агент:', data.agent?.name || 'Unknown');
      console.log('   Время:', data.timestamp);
      
      userSocket.disconnect();
      resolve(userSocket);
    });

    userSocket.on('error', (error) => {
      console.error('❌ Ошибка пользователя:', error);
      userSocket.disconnect();
      reject(error);
    });

    userSocket.on('disconnect', () => {
      console.log('🔌 Пользователь отключен\n');
    });

    // Таймаут на случай если агент не ответит
    setTimeout(() => {
      console.log('⏱️ Таймаут ожидания ответа агента');
      userSocket.disconnect();
      resolve(userSocket);
    }, 10000);
  });
}

// Тест 2: Подключение агента
function testAgentConnection() {
  return new Promise((resolve, reject) => {
    console.log('👨‍💼 Тест 2: Подключение агента');
    
    const agentSocket = io(SERVER_URL);
    
    agentSocket.on('connect', () => {
      console.log('✅ Агент подключен, Socket ID:', agentSocket.id);
      
      // Аутентификация агента
      agentSocket.emit('agent:authenticate', {
        token: AGENT_TOKEN
      });
    });

    agentSocket.on('auth:success', (data) => {
      console.log('✅ Агент аутентифицирован');
      console.log('   Email:', data.agent?.email);
      
      // Присоединяемся к чату заказа
      console.log('\n📥 Присоединение к чату заказа...');
      agentSocket.emit('agent:join-order', {
        orderId: TEST_ORDER_ID
      });
    });

    agentSocket.on('auth:error', (error) => {
      console.error('❌ Ошибка аутентификации агента:', error.message);
      agentSocket.disconnect();
      reject(error);
    });

    agentSocket.on('order:joined', (data) => {
      console.log('✅ Агент присоединился к заказу');
      console.log('   Order ID:', data.orderId);
      console.log('   Сообщений в истории:', data.messages?.length || 0);
      
      // Ждем сообщение от пользователя
      console.log('\n⏳ Ожидание сообщения от пользователя...');
    });

    agentSocket.on('user:message', (data) => {
      console.log('✅ Получено сообщение от пользователя');
      console.log('   Сообщение:', data.message);
      console.log('   Email:', data.email);
      console.log('   Время:', data.timestamp);
      
      // Отправляем ответ
      console.log('\n📤 Отправка ответа от агента...');
      agentSocket.emit('agent:message', {
        orderId: data.orderId,
        message: 'Здравствуйте! Это ответ от агента поддержки'
      });
    });

    agentSocket.on('message:sent', (data) => {
      console.log('✅ Сообщение агента отправлено');
      console.log('   Сообщение:', data.message);
      console.log('   Время:', data.timestamp);
      
      setTimeout(() => {
        agentSocket.disconnect();
        resolve(agentSocket);
      }, 2000);
    });

    agentSocket.on('chats:recent', (chats) => {
      console.log('📋 Получен список последних чатов:', chats.length);
    });

    agentSocket.on('user:joined', (data) => {
      console.log('👤 Пользователь присоединился к чату');
      console.log('   Order ID:', data.orderId);
      console.log('   Email:', data.email);
    });

    agentSocket.on('error', (error) => {
      console.error('❌ Ошибка агента:', error);
      agentSocket.disconnect();
      reject(error);
    });

    agentSocket.on('disconnect', () => {
      console.log('🔌 Агент отключен\n');
    });

    // Таймаут
    setTimeout(() => {
      console.log('⏱️ Таймаут теста агента');
      agentSocket.disconnect();
      resolve(agentSocket);
    }, 15000);
  });
}

// Тест 3: Одновременное подключение
async function testSimultaneousConnections() {
  console.log('🔄 Тест 3: Одновременное подключение пользователя и агента\n');
  
  const agentSocket = io(SERVER_URL);
  const userSocket = io(SERVER_URL);
  
  return new Promise((resolve) => {
    let agentReady = false;
    let userReady = false;
    
    // Настройка агента
    agentSocket.on('connect', () => {
      console.log('✅ Агент подключен');
      agentSocket.emit('agent:authenticate', { token: AGENT_TOKEN });
    });
    
    agentSocket.on('auth:success', () => {
      console.log('✅ Агент аутентифицирован');
      agentSocket.emit('agent:join-order', { orderId: TEST_ORDER_ID });
      agentReady = true;
      checkBothReady();
    });
    
    agentSocket.on('auth:error', () => {
      console.log('⚠️ Ошибка аутентификации агента (возможно неверный токен)');
      agentReady = true;
      checkBothReady();
    });
    
    // Настройка пользователя
    userSocket.on('connect', () => {
      console.log('✅ Пользователь подключен');
      userSocket.emit('user:join', {
        orderId: TEST_ORDER_ID,
        email: TEST_EMAIL
      });
    });
    
    userSocket.on('chat:joined', () => {
      console.log('✅ Пользователь присоединился к чату');
      userReady = true;
      checkBothReady();
    });
    
    userSocket.on('error', () => {
      console.log('⚠️ Ошибка подключения пользователя (возможно заказ не найден)');
      userReady = true;
      checkBothReady();
    });
    
    function checkBothReady() {
      if (agentReady && userReady) {
        console.log('\n📤 Отправка сообщения от пользователя...');
        userSocket.emit('user:message', {
          message: 'Тестовое сообщение при одновременном подключении'
        });
        
        setTimeout(() => {
          console.log('\n✅ Тест завершен');
          agentSocket.disconnect();
          userSocket.disconnect();
          resolve();
        }, 3000);
      }
    }
    
    // Обработка сообщений
    agentSocket.on('user:message', (data) => {
      console.log('✅ Агент получил сообщение:', data.message);
      agentSocket.emit('agent:message', {
        orderId: TEST_ORDER_ID,
        message: 'Ответ агента на одновременное подключение'
      });
    });
    
    userSocket.on('agent:message', (data) => {
      console.log('✅ Пользователь получил ответ:', data.message);
    });
    
    // Таймаут
    setTimeout(() => {
      agentSocket.disconnect();
      userSocket.disconnect();
      resolve();
    }, 10000);
  });
}

// Запуск тестов
async function runTests() {
  console.log('═══════════════════════════════════════════════════════\n');
  
  try {
    // Тест 1: Пользователь
    await testUserConnection();
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Тест 2: Агент
    await testAgentConnection();
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Тест 3: Одновременно
    await testSimultaneousConnections();
    
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('✅ Все тесты завершены!');
    console.log('═══════════════════════════════════════════════════════\n');
    
  } catch (error) {
    console.error('\n❌ Ошибка при выполнении тестов:', error);
  }
  
  process.exit(0);
}

// Инструкции
console.log('═══════════════════════════════════════════════════════');
console.log('📝 ИНСТРУКЦИЯ ПО ИСПОЛЬЗОВАНИЮ:');
console.log('═══════════════════════════════════════════════════════');
console.log('1. Убедитесь что сервер запущен на', SERVER_URL);
console.log('2. Замените TEST_ORDER_ID на реальный ID заказа');
console.log('3. Замените AGENT_TOKEN на реальный токен агента');
console.log('4. Запустите: node test-support-websocket.js');
console.log('═══════════════════════════════════════════════════════\n');

// Проверка параметров
if (TEST_ORDER_ID === 'test-order-id') {
  console.log('⚠️  ВНИМАНИЕ: Используется тестовый Order ID');
  console.log('   Замените TEST_ORDER_ID на реальный ID заказа\n');
}

if (AGENT_TOKEN === 'your-agent-token') {
  console.log('⚠️  ВНИМАНИЕ: Используется тестовый токен агента');
  console.log('   Замените AGENT_TOKEN на реальный токен\n');
}

console.log('Нажмите Ctrl+C для отмены или подождите 3 секунды...\n');

setTimeout(() => {
  runTests();
}, 3000);
