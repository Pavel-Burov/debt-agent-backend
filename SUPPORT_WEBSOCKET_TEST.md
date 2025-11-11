# Тестирование WebSocket саппорта

## 📋 Обзор

Система поддержки использует WebSocket для real-time коммуникации между пользователями и агентами поддержки.

## 🔍 Что проверяется

1. **Подключение пользователя** - присоединение к чату заказа
2. **Подключение агента** - аутентификация и присоединение к чатам
3. **Отправка сообщений** - от пользователя к агенту и обратно
4. **История сообщений** - загрузка предыдущих сообщений
5. **Уведомления** - real-time уведомления о новых сообщениях

## 🧪 Способы тестирования

### 1. Визуальный тест (рекомендуется)

Откройте в браузере:
```
http://localhost:3001/test-support-chat.html
```

**Инструкция:**
1. Введите Order ID (ID существующего заказа)
2. Введите Email (email из заказа)
3. Нажмите "Подключиться"
4. Отправьте тестовое сообщение
5. Проверьте логи внизу страницы

### 2. Простой Node.js тест

```bash
node test-support-simple.js <ORDER_ID> <EMAIL>
```

**Пример:**
```bash
node test-support-simple.js "123e4567-e89b-12d3-a456-426614174000" "user@example.com"
```

### 3. Полный тест с агентом

```bash
node test-support-websocket.js
```

**Перед запуском отредактируйте файл:**
- Замените `TEST_ORDER_ID` на реальный ID заказа
- Замените `AGENT_TOKEN` на токен агента (получите через `/api/auth/login`)

## 📡 WebSocket Events

### События от пользователя:

#### `user:join`
Присоединение к чату заказа
```javascript
socket.emit('user:join', {
    orderId: 'order-uuid',
    email: 'user@example.com'
});
```

#### `user:message`
Отправка сообщения
```javascript
socket.emit('user:message', {
    message: 'Текст сообщения'
});
```

### События от агента:

#### `agent:authenticate`
Аутентификация агента
```javascript
socket.emit('agent:authenticate', {
    token: 'jwt-token'
});
```

#### `agent:join-order`
Присоединение к чату заказа
```javascript
socket.emit('agent:join-order', {
    orderId: 'order-uuid'
});
```

#### `agent:message`
Отправка сообщения от агента
```javascript
socket.emit('agent:message', {
    orderId: 'order-uuid',
    message: 'Текст ответа'
});
```

### События от сервера:

#### `chat:joined`
Успешное присоединение к чату
```javascript
socket.on('chat:joined', (data) => {
    // data.orderId
    // data.messages - история сообщений
});
```

#### `message:sent`
Подтверждение отправки сообщения
```javascript
socket.on('message:sent', (data) => {
    // data.message
    // data.timestamp
    // data.isFromUser
});
```

#### `agent:message`
Новое сообщение от агента
```javascript
socket.on('agent:message', (data) => {
    // data.message
    // data.agent.name
    // data.timestamp
});
```

#### `user:message`
Новое сообщение от пользователя (для агентов)
```javascript
socket.on('user:message', (data) => {
    // data.message
    // data.email
    // data.orderId
    // data.timestamp
});
```

#### `error`
Ошибка
```javascript
socket.on('error', (error) => {
    // error.message
});
```

## 🔧 Проверка работоспособности

### Шаг 1: Создайте тестовый заказ

```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "phone": "+1234567890"
  }'
```

Сохраните полученный `id` заказа.

### Шаг 2: Создайте агента (если нет)

```bash
npm run create-agent
```

Или через API:
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "agent@example.com",
    "password": "password123",
    "name": "Test Agent"
  }'
```

### Шаг 3: Получите токен агента

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "agent@example.com",
    "password": "password123"
  }'
```

Сохраните полученный `token`.

### Шаг 4: Запустите тест

Используйте любой из способов тестирования выше.

## 🐛 Troubleshooting

### Ошибка "Order not found"
- Проверьте что Order ID существует в базе
- Проверьте что email совпадает с email в заказе

### Ошибка "Invalid token"
- Проверьте что токен агента актуален
- Проверьте что JWT_SECRET в .env совпадает

### Ошибка подключения
- Проверьте что сервер запущен
- Проверьте что порт 3001 доступен
- Проверьте настройки CORS в .env

### Сообщения не доходят
- Проверьте что оба участника подключены
- Проверьте логи сервера на ошибки
- Проверьте что сообщения сохраняются в БД

## 📊 Проверка в базе данных

Проверить сохраненные сообщения:
```sql
SELECT * FROM support_chats 
WHERE "orderId" = 'your-order-id' 
ORDER BY "createdAt" DESC;
```

Проверить подключенных агентов:
```sql
SELECT * FROM support_agents 
WHERE "isActive" = true;
```

## 🔍 Логи сервера

При работе WebSocket сервер выводит логи:
```
Socket connected: <socket-id>
User <email> joined order <order-id>
Message from user <email> in order <order-id>
Agent <email> connected
Message from agent <email> to order <order-id>
Socket disconnected: <socket-id>
```

Следите за этими логами для диагностики проблем.

## ✅ Ожидаемое поведение

1. **Пользователь подключается** → получает историю сообщений
2. **Пользователь отправляет сообщение** → сообщение сохраняется в БД и отправляется агентам
3. **Агент получает уведомление** → видит новое сообщение
4. **Агент отвечает** → ответ сохраняется и отправляется пользователю
5. **Пользователь получает ответ** → видит сообщение в real-time

## 📝 Примечания

- WebSocket работает на том же порту что и HTTP сервер (3001)
- Все сообщения сохраняются в базу данных
- История сообщений загружается при подключении
- Агенты должны быть аутентифицированы через JWT
- Пользователи идентифицируются по email и orderId
