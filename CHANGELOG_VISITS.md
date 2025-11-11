# Changelog - Visits API

## Добавлено в API_DOCUMENTATION.md

### Новый раздел: Visits API

**Endpoint:** `POST /api/visits/notify`

Отправляет уведомление о посещении сайта в отдельный Telegram канал.

### Основные возможности:

1. **Автоматическое определение геолокации** по IP адресу
2. **Отслеживание источника перехода** (referrer)
3. **Запись URL страницы** для аналитики
4. **Отдельный Telegram канал** для уведомлений о посещениях

### Примеры интеграции:

Добавлены примеры для:
- ✅ Vanilla JavaScript
- ✅ React
- ✅ Next.js (App Router)
- ✅ Vue.js

### Обновлены разделы:

1. **Telegram Notifications** - добавлен тип уведомления "Посещение сайта"
2. **Environment Variables** - добавлена переменная `TELEGRAM_VISITS_CHAT_ID`
3. **Testing** - добавлены инструкции по тестированию Visits API

### Формат уведомления в Telegram:

```
👁️ Новое посещение сайта

🇺🇸 Страна: US
📍 Штат: California
📄 Страница: /pricing
🔗 Referrer: https://google.com
🕐 Время: 11.11.2025, 15:30:45
```

### Настройка:

Добавьте в `.env`:
```env
TELEGRAM_VISITS_CHAT_ID=your_visits_chat_id
```

### Тестирование:

```bash
# Через curl
curl -X POST http://localhost:3001/api/visits/notify \
  -H "Content-Type: application/json" \
  -d '{"page": "/test", "referrer": "https://google.com"}'

# Через браузер
http://localhost:3001/visit-tracker-example.html
```

## Связанные файлы:

- `src/routes/visits.ts` - роут для обработки запросов
- `src/services/telegramService.ts` - обновлен для поддержки нового типа уведомлений
- `src/services/geoService.ts` - добавлен метод `getGeoData()`
- `src/types/index.ts` - добавлен тип `VisitNotificationRequest`
- `prisma/schema.prisma` - добавлен тип `SITE_VISIT` в enum `NotificationType`
- `public/visit-tracker-example.html` - пример HTML страницы
- `VISITS_API.md` - подробная документация
- `VISITS_SETUP.md` - инструкция по настройке
- `QUICK_START_VISITS.md` - быстрый старт

## Миграция базы данных:

```bash
npx prisma migrate dev
# или
npx prisma db push
```
