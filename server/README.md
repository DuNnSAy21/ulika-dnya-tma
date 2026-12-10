# Сервер и Telegram-бот для «УЛИКА ДНЯ»

Лёгкий сервер на чистом Node.js 18+ (без сторонних npm-пакетов), который обеспечивает:
- **Глобальную таблицу лидеров** (`/api/leaderboard`, `/api/score`) со сбалансированной формулой рейтинга;
- **Реальную оплату Telegram Stars (`XTR`)** через `createInvoiceLink`, `pre_checkout_query` и `successful_payment`;
- **Ежедневные пуш-уведомления в Telegram** при выходе нового Дела дня `#N`;
- **Реферальную систему** (уведомление и награда пригласившему при заходе друга по `startapp=ref_<uid>`);
- **Конфигурацию Adsgram** (`/api/config`).

## Запуск

1. Скопируйте `server/.env.example` в `server/.env` и заполните `BOT_TOKEN`, `BOT_USERNAME`, `WEBAPP_URL`, `ADSGRAM_BLOCK_ID`.
2. Запустите:
   ```bash
   node server/index.js
   ```
3. Откройте `http://localhost:3000` (или подключите HTTPS-домен в `@BotFather` → Bot Settings → Menu Button / Mini App).
