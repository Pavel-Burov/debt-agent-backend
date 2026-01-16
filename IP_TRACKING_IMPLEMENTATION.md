# Реализация отслеживания IP и страны пользователя

## Что было сделано

### 1. Добавлена поддержка Cloudflare в Express (`src/index.ts`)
```typescript
app.set('trust proxy', true);
```
Это позволяет Express корректно обрабатывать заголовки прокси.

### 2. Улучшен метод получения IP (`src/services/geoService.ts`)
Приоритет получения IP:
1. **cf-connecting-ip** — заголовок Cloudflare (самый надёжный)
2. **x-forwarded-for** — стандартный заголовок прокси
3. **req.ip** — после trust proxy
4. **remoteAddress** — прямое соединение

### 3. Обновлено уведомление в Telegram (`src/services/telegramService.ts`)
Добавлена строка с IP адресом в сообщение о посещении:
```
🌐 IP: 73.162.91.14
🇺🇸 Страна: US
📍 Штат: California
```

### 4. Передача IP в уведомление (`src/routes/visits.ts`)
```typescript
const notificationData = {
  orderId: `visit-${Date.now()}`,
  type: 'SITE_VISIT' as const,
  orderData: {
    email: page || req.path || '/',
    phone: referrer || req.headers.referer || 'Прямой переход',
    country: geoData?.country,
    state: geoData?.region
  },
  clientIP  // ← добавлен IP
};
```

### 5. Обновлён тип данных (`src/types/index.ts`)
```typescript
export interface TelegramNotificationData {
  // ...
  clientIP?: string;  // ← новое поле
}
```

## Как это работает

1. Пользователь заходит на сайт
2. Браузер делает `fetch('https://api.usagovdebt.com/api/visits/notify')`
3. Запрос проходит через Cloudflare
4. Cloudflare добавляет заголовки:
   - `cf-connecting-ip: 73.162.91.14`
   - `cf-ipcountry: US`
   - `x-forwarded-for: 73.162.91.14`
5. Сервер извлекает IP из заголовков
6. GeoIP определяет страну и регион по IP
7. Отправляется уведомление в Telegram с IP и геоданными

## Безопасность

✅ Фронтенд НЕ передаёт IP или страну  
✅ Сервер получает данные из заголовков Cloudflare  
✅ Cloudflare — доверенный прокси  
✅ Пользователь не может подделать эти данные
