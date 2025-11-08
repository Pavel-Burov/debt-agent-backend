# API Documentation - Debt Cancellation Backend

## Base URL
```
http://localhost:3001/api
```

## Authentication
В текущей MVP версии аутентификация не требуется. В продакшене рекомендуется добавить API ключи или JWT токены.

## Orders API

### Create Order
Создание нового заказа. Сумма и промокод будут указаны после выбора тарифного плана.

**Endpoint:** `POST /orders`

**Request Body:**
```json
{
  "email": "user@example.com",
  "phone": "+1234567890",
  "country": "US",
  "state": "CA"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "phone": "+1234567890",
    "country": "US",
    "state": "CA",
    "status": "PENDING",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Update Order with Tariff
Обновление заказа с выбранным тарифным планом и промокодом. Промокод применяется на этом этапе, рассчитывается скидка и генерируется ссылка на оплату.

**Endpoint:** `PATCH /orders/:id/tariff`

**Request Body:**
```json
{
  "amount": 100.00,
  "promoCode": "WELCOME10"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "phone": "+1234567890",
    "country": "US",
    "state": "CA",
    "finalAmount": 90.00,
    "status": "PENDING",
    "promoCode": "WELCOME10",
    "discount": 10.00,
    "paymentUrl": "https://payment.example.com/pay?...",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Get Order
Получение заказа по ID.

**Endpoint:** `GET /orders/:id`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "amount": 100.00,
    "finalAmount": 90.00,
    "status": "PAID",
    "promoCode": "WELCOME10",
    "discount": 10.00,
    "country": "US",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Search Orders
Поиск заказов для саппорт панели.

**Endpoint:** `GET /orders`

**Query Parameters:**
- `email` (optional) - Поиск по email
- `status` (optional) - Фильтр по статусу (PENDING, PAID, CANCELLED, REFUNDED)
- `country` (optional) - Фильтр по стране (2-буквенный код)
- `promoCode` (optional) - Поиск по промокоду
- `page` (optional) - Номер страницы (по умолчанию 1)
- `limit` (optional) - Количество на странице (по умолчанию 20, максимум 100)

**Example:** `GET /orders?email=user@example.com&status=PAID&page=1&limit=10`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "amount": 100.00,
      "finalAmount": 90.00,
      "status": "PAID",
      "promoCode": "WELCOME10",
      "discount": 10.00,
      "country": "US",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

### Update Order Status
Обновление статуса заказа (webhook для платежной системы).

**Endpoint:** `PATCH /orders/:id/status`

**Request Body:**
```json
{
  "status": "PAID",
  "paymentId": "payment_123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order status updated"
}
```

### Get Order Statistics
Получение статистики заказов.

**Endpoint:** `GET /orders/admin/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalOrders": 150,
    "totalRevenue": 12500.00,
    "statusStats": [
      { "status": "PAID", "_count": { "id": 100 } },
      { "status": "PENDING", "_count": { "id": 30 } },
      { "status": "CANCELLED", "_count": { "id": 20 } }
    ],
    "countryStats": [
      { "country": "US", "_count": { "id": 80 } },
      { "country": "CA", "_count": { "id": 30 } },
      { "country": "GB", "_count": { "id": 25 } }
    ]
  }
}
```

## Promo Codes API

### Validate Promo Code
Валидация промокода перед применением.

**Endpoint:** `POST /promo/validate`

**Request Body:**
```json
{
  "code": "WELCOME10"
}
```

**Response (Valid):**
```json
{
  "success": true,
  "data": {
    "isValid": true,
    "discount": 10,
    "discountType": "PERCENTAGE"
  }
}
```

**Response (Invalid):**
```json
{
  "success": true,
  "data": {
    "isValid": false,
    "message": "Промокод не найден"
  }
}
```

## Support API

### Add Support Message
Добавление сообщения в саппорт чат. Можно создать чат с привязкой к заказу или без него.

**Endpoint:** `POST /support/messages`

**Request Body (с заказом):**
```json
{
  "orderId": "uuid",
  "message": "Помогите с заказом",
  "isFromUser": true
}
```

**Request Body (без заказа):**
```json
{
  "email": "user@example.com",
  "phone": "+1234567890",
  "country": "US",
  "state": "CA",
  "message": "У меня вопрос по услуге",
  "isFromUser": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message added successfully"
}
```

### Get Order Messages
Получение всех сообщений по заказу.

**Endpoint:** `GET /support/orders/:orderId/messages`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "message": "Помогите с заказом",
      "isFromUser": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    {
      "id": "uuid",
      "message": "Конечно, чем могу помочь?",
      "isFromUser": false,
      "createdAt": "2024-01-01T00:05:00.000Z"
    }
  ]
}
```

### Get Order with Messages
Получение заказа со всеми сообщениями (для саппорт панели).

**Endpoint:** `GET /support/orders/:orderId`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "amount": 100.00,
    "finalAmount": 90.00,
    "status": "PAID",
    "promoCode": "WELCOME10",
    "discount": 10.00,
    "country": "US",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "messages": [
      {
        "id": "uuid",
        "message": "Помогите с заказом",
        "isFromUser": true,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Get Recent Chats
Получение последних чатов для саппорт дашборда.

**Endpoint:** `GET /support/chats/recent?limit=50`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "orderId": "uuid",
      "message": "Помогите с заказом",
      "isFromUser": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "order": {
        "email": "user@example.com",
        "status": "PAID",
        "finalAmount": 90.00
      }
    }
  ]
}
```

## Error Responses

Все ошибки возвращаются в следующем формате:

```json
{
  "success": false,
  "message": "Error description",
  "details": "Additional error details (optional)"
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `404` - Not Found
- `500` - Internal Server Error

## Telegram Notifications

Система автоматически отправляет уведомления в Telegram при:

1. **Использовании промокода** - в промо чат
2. **Создании заказа** - в общий чат
3. **Оплате заказа** - в общий чат
4. **Отмене заказа** - в общий чат

Формат уведомлений включает:
- Email пользователя
- Сумму заказа
- Промокод (если использован)
- Страну пользователя
- ID заказа

## Authentication API

### Login Agent
Авторизация саппорт агента.

**Endpoint:** `POST /auth/login`

**Request Body:**
```json
{
  "email": "agent@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "agent": {
      "id": "uuid",
      "email": "agent@example.com",
      "name": "Agent Name",
      "role": "AGENT"
    }
  }
}
```

### Get Agent Info
Получение информации о текущем агенте.

**Endpoint:** `GET /auth/me`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "agent@example.com",
    "name": "Agent Name",
    "role": "AGENT",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Create Agent (Admin only)
Создание нового саппорт агента.

**Endpoint:** `POST /auth/agents`

**Headers:**
```
Authorization: Bearer ADMIN_JWT_TOKEN
```

**Request Body:**
```json
{
  "email": "newagent@example.com",
  "name": "New Agent",
  "password": "password123",
  "role": "AGENT"
}
```

## WebSocket API

### Connection
Подключение к WebSocket серверу:
```javascript
const socket = io('http://localhost:3003');
```

### User Events (Пользователи)

#### Join Order Chat
Подключение пользователя к чату заказа:
```javascript
socket.emit('user:join', {
  orderId: 'uuid-заказа',
  email: 'user@example.com'
});

// Ответ сервера
socket.on('chat:joined', (data) => {
  console.log('Подключен к чату:', data.orderId);
  console.log('История сообщений:', data.messages);
});
```

#### Send Message
Отправка сообщения от пользователя:
```javascript
socket.emit('user:message', {
  message: 'Помогите с заказом'
});

// Подтверждение отправки
socket.on('message:sent', (data) => {
  console.log('Сообщение отправлено:', data);
});
```

#### Receive Agent Response
Получение ответа от агента:
```javascript
socket.on('agent:message', (data) => {
  console.log('Ответ агента:', data.message);
  console.log('Время:', data.timestamp);
});
```

### Agent Events (Саппорт агенты)

#### Authenticate Agent
Авторизация агента в WebSocket:
```javascript
socket.emit('agent:authenticate', {
  token: 'JWT_TOKEN'
});

// Результат авторизации
socket.on('auth:success', (data) => {
  console.log('Авторизован как:', data.agent.email);
});

socket.on('auth:error', (data) => {
  console.log('Ошибка авторизации:', data.message);
});
```

#### Join Order Chat
Подключение агента к чату заказа:
```javascript
socket.emit('agent:join-order', {
  orderId: 'uuid-заказа'
});

// Подключение успешно
socket.on('order:joined', (data) => {
  console.log('Подключен к заказу:', data.orderId);
  console.log('Информация о заказе:', data.order);
  console.log('История сообщений:', data.messages);
});
```

#### Send Response
Отправка ответа пользователю:
```javascript
socket.emit('agent:message', {
  orderId: 'uuid-заказа',
  message: 'Здравствуйте! Чем могу помочь?'
});
```

#### Receive User Messages
Получение сообщений от пользователей:
```javascript
socket.on('user:message', (data) => {
  console.log('Сообщение от пользователя:', data.message);
  console.log('Email пользователя:', data.email);
  console.log('ID заказа:', data.orderId);
});
```

#### User Status Events
Уведомления о статусе пользователей:
```javascript
// Пользователь подключился
socket.on('user:joined', (data) => {
  console.log('Пользователь подключился:', data.email);
  console.log('К заказу:', data.orderId);
});

// Пользователь отключился
socket.on('user:left', (data) => {
  console.log('Пользователь покинул заказ:', data.orderId);
});
```

#### Recent Chats
Получение списка последних чатов:
```javascript
// Автоматически отправляется при авторизации агента
socket.on('chats:recent', (data) => {
  console.log('Последние чаты:', data);
});
```

### Error Handling
Обработка ошибок WebSocket:
```javascript
socket.on('error', (data) => {
  console.error('WebSocket ошибка:', data.message);
});

socket.on('connect_error', (error) => {
  console.error('Ошибка подключения:', error);
});
```

### Complete Example - User Chat
```html
<!DOCTYPE html>
<html>
<head>
    <script src="/socket.io/socket.io.js"></script>
</head>
<body>
    <div id="messages"></div>
    <input type="text" id="messageInput" placeholder="Введите сообщение...">
    <button onclick="sendMessage()">Отправить</button>

    <script>
        const socket = io('http://localhost:3003');
        
        // Подключение к чату заказа
        socket.emit('user:join', {
            orderId: 'your-order-id',
            email: 'user@example.com'
        });
        
        // Получение истории сообщений
        socket.on('chat:joined', (data) => {
            data.messages.forEach(msg => {
                addMessage(msg.message, msg.isFromUser ? 'user' : 'agent');
            });
        });
        
        // Получение ответов от агента
        socket.on('agent:message', (data) => {
            addMessage(data.message, 'agent');
        });
        
        // Отправка сообщения
        function sendMessage() {
            const input = document.getElementById('messageInput');
            const message = input.value.trim();
            
            if (message) {
                socket.emit('user:message', { message });
                addMessage(message, 'user');
                input.value = '';
            }
        }
        
        function addMessage(text, sender) {
            const messages = document.getElementById('messages');
            const div = document.createElement('div');
            div.className = sender;
            div.textContent = text;
            messages.appendChild(div);
        }
    </script>
</body>
</html>
```

### Complete Example - Agent Panel
```html
<!DOCTYPE html>
<html>
<head>
    <script src="/socket.io/socket.io.js"></script>
</head>
<body>
    <div>
        <input type="text" id="tokenInput" placeholder="JWT Token">
        <button onclick="authenticate()">Авторизоваться</button>
    </div>
    
    <div>
        <input type="text" id="orderIdInput" placeholder="Order ID">
        <button onclick="joinOrder()">Подключиться к заказу</button>
    </div>
    
    <div id="messages"></div>
    <input type="text" id="responseInput" placeholder="Ответ пользователю...">
    <button onclick="sendResponse()">Отправить</button>

    <script>
        const socket = io('http://localhost:3003');
        let currentOrderId = null;
        
        function authenticate() {
            const token = document.getElementById('tokenInput').value;
            socket.emit('agent:authenticate', { token });
        }
        
        function joinOrder() {
            const orderId = document.getElementById('orderIdInput').value;
            currentOrderId = orderId;
            socket.emit('agent:join-order', { orderId });
        }
        
        function sendResponse() {
            const input = document.getElementById('responseInput');
            const message = input.value.trim();
            
            if (message && currentOrderId) {
                socket.emit('agent:message', {
                    orderId: currentOrderId,
                    message
                });
                input.value = '';
            }
        }
        
        // Event handlers
        socket.on('auth:success', (data) => {
            console.log('Авторизован:', data.agent.email);
        });
        
        socket.on('order:joined', (data) => {
            console.log('Подключен к заказу:', data.orderId);
            // Показать историю сообщений
        });
        
        socket.on('user:message', (data) => {
            addMessage(`${data.email}: ${data.message}`, 'user');
        });
        
        socket.on('user:joined', (data) => {
            console.log('Пользователь подключился:', data.email);
        });
        
        function addMessage(text, sender) {
            const messages = document.getElementById('messages');
            const div = document.createElement('div');
            div.className = sender;
            div.textContent = text;
            messages.appendChild(div);
        }
    </script>
</body>
</html>
```

## CORS Configuration

Для работы с фронтенд приложениями настройте переменную окружения:
```env
FRONTEND_URL=http://localhost:3000
```

Или для разработки можно использовать `*` (не рекомендуется для продакшена):
```env
FRONTEND_URL=*
```

## Webhook Integration

Для интеграции с платежными системами используйте endpoint:
`PATCH /orders/:id/status`

Рекомендуется добавить проверку webhook signature для безопасности.

## Testing

### API Testing
Используйте предоставленные PowerShell скрипты:
```bash
# Полное тестирование API
powershell -ExecutionPolicy Bypass -File test-api.ps1

# Тестирование промокодов
powershell -ExecutionPolicy Bypass -File test-promo.ps1

# Получение JWT токена
powershell -ExecutionPolicy Bypass -File get-token.ps1
```

### WebSocket Testing
Откройте в браузере тестовую страницу:
```
http://localhost:3003/chat-test.html
```

### Health Check
```bash
curl http://localhost:3003/health
```
