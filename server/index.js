// server/index.js
// Единый лёгкий сервер + Telegram-бот для «УЛИКА ДНЯ» (Node.js 18+, без внешних npm-зависимостей).
// Функции:
// 1. Раздача статики Mini App (index.html, style.css, js/*, assets/*)
// 2. Таблица лидеров (/api/leaderboard, /api/score) со сбалансированным рейтингом
// 3. Рефералы (/api/referral) и подписки на пуши (/api/notifications)
// 4. Реальные инвойсы Telegram Stars (XTR) через Bot API createInvoiceLink (/api/create-invoice)
// 5. Telegram-бот (polling): /start, pre_checkout_query, successful_payment, ежедневная рассылка «Новое дело дня #N»

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(__dirname, 'data.json');

// Загружаем .env при наличии
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const PORT = Number(process.env.PORT || 3000);
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const BOT_USERNAME = process.env.BOT_USERNAME || 'ulika_dnya_bot';
const WEBAPP_URL = process.env.WEBAPP_URL || `http://localhost:${PORT}`;
const ADSGRAM_BLOCK_ID = process.env.ADSGRAM_BLOCK_ID || '';

// Каталог товаров Telegram Stars (XTR)
const STARS_ITEMS = {
  theme_midnight: { title: 'Стиль «Полуночный архив»', desc: 'Тёмно-синяя кожа и серебристая отделка', stars: 50 },
  theme_emerald: { title: 'Стиль «Изумрудный клуб»', desc: 'Сукно закрытого салона и латунь', stars: 75 },
  theme_crimson: { title: 'Стиль «Багровый экспресс»', desc: 'Бархат Восточного экспресса и золото', stars: 75 },
  theme_gold: { title: 'Стиль «Золотой нуар» + Архив', desc: 'Позолоченный кабинет и полный Архив дел', stars: 100 },
  frame_emerald_seal: { title: 'Рамка «Изумрудный штемпель»', desc: 'Выделение профиля в таблице лидеров', stars: 35 },
  frame_crimson_wax: { title: 'Рамка «Багровый сургуч»', desc: 'Сургучная печать в таблице лидеров', stars: 35 },
  frame_gold_syndicate: { title: 'Рамка «Золотая печать»', desc: 'Золотой блеск элиты в лидерборде', stars: 40 },
  frame_silver_cipher: { title: 'Рамка «Серебро шифра»', desc: 'Платиновая рамка мастера криптографии', stars: 50 },
  thread_emerald_cord: { title: 'Нить «Изумрудный шнур»', desc: 'Плетёный нефритовый шнур на доске', stars: 35 },
  thread_gold_silk: { title: 'Нить «Золотой шёлк»', desc: 'Витая золотая нить Синдиката', stars: 40 },
  thread_cyan_cipher: { title: 'Нить «Фосфорный шифр»', desc: 'Светящаяся цианотипическая нить', stars: 45 },
  stamp_royal_wax: { title: 'Штамп «Королевский сургуч»', desc: 'Объёмный оттиск на карточках', stars: 40 },
  stamp_gold_foil: { title: 'Штамп «Золотое тиснение»', desc: 'Оттиск золотой фольгой на уликах', stars: 45 },
  pack_shields: { title: 'Щит серии ×2 + Интуиция ×2', desc: 'Защита серии и 2 подсказки без рекламы', stars: 25 },
  pack_forensic: { title: 'Набор криминалиста', desc: '3 Жетона Интуиции + 3 Отмычки для полевых экспертиз', stars: 35 },
  pack_archive: { title: 'Полный Архив дел навсегда', desc: 'Доступ ко всем прошлым делам архива', stars: 50 },
  pack_night_watch: { title: 'Набор «Ночной дозор»', desc: 'Тема «Полуночный архив» + Нить «Фосфорный шифр» + 2 Щита + 3 Интуиции', stars: 90 },
  pack_coffee: { title: 'Кофе для сыщика (Поддержка)', desc: 'Поддержать разработку + 2 Интуиции и значок мецената', stars: 50 },
  pack_vip: { title: 'VIP-пакет «Комиссар»', desc: 'Золотой нуар + Рамка + Архив + 3 Щита серии', stars: 150 },
  pack_season_pass: { title: 'Пропуск «Сезон Синдиката»', desc: 'Золотая нить + Золотое тиснение + Архив + 5 Интуиции + 3 Щита', stars: 199 },
};

function getTodayCaseNumber(date = new Date()) {
  const startUtc = Date.UTC(2026, 11, 1);
  const currentUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(1, Math.floor((currentUtc - startUtc) / 86400000) + 1);
}

// Простое файловое хранилище JSON
function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupted file
  }
  return {
    players: {}, // { [userId]: { userId, name, username, frame, xp, rating, streak, todayCase, todayRating, todayTimeSec, notificationsEnabled, referrals: [], referredBy } }
    lastBroadcastCase: getTodayCaseNumber(),
    payments: [],
  };
}

let db = loadDb();
function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB] save failed:', err.message);
  }
}

// Проверка подписи Telegram WebApp initData (HMAC-SHA256)
function verifyInitData(initData) {
  if (!BOT_TOKEN || !initData) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const expectedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
    if (expectedHash !== hash) return null;
    const userJson = params.get('user');
    return userJson ? JSON.parse(userJson) : null;
  } catch {
    return null;
  }
}

// Вызов Telegram Bot API
async function tgApi(method, payload) {
  if (!BOT_TOKEN) return null;
  const resp = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await resp.json();
  if (!data.ok) {
    console.warn(`[TG API] ${method} error:`, data.description);
  }
  return data;
}

// Рассылка уведомления «Новое дело дня #N» всем подписчикам
async function broadcastNewDailyCase(caseNumber) {
  if (!BOT_TOKEN) return;
  const subscribers = Object.values(db.players).filter((p) => p.notificationsEnabled && /^\d+$/.test(String(p.userId)));
  console.log(`[Broadcast] Отправка Дела #${caseNumber} для ${subscribers.length} игроков...`);

  for (const player of subscribers) {
    try {
      await tgApi('sendMessage', {
        chat_id: player.userId,
        text: `<b>Новое Дело дня #${caseNumber} уже на столе!</b>\n\nРаспутай красную нить Синдиката, вычисли Главаря и удержи своё место в таблице лидеров.`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[{ text: `Открыть Дело #${caseNumber}`, web_app: { url: WEBAPP_URL } }]],
        },
      });
    } catch {
      // Игнорируем заблокировавших бота пользователей
    }
  }
}

// Планировщик смены дня (проверяет раз в минуту)
setInterval(() => {
  const today = getTodayCaseNumber();
  if (today > (db.lastBroadcastCase || 0)) {
    db.lastBroadcastCase = today;
    saveDb();
    broadcastNewDailyCase(today);
  }
}, 60_000);

// Polling Telegram-бота (обработка /start, Stars pre_checkout_query и successful_payment)
let updateOffset = 0;
async function pollBotUpdates() {
  if (!BOT_TOKEN) return;
  try {
    const res = await tgApi('getUpdates', { offset: updateOffset, timeout: 20, allowed_updates: ['message', 'pre_checkout_query'] });
    if (res?.ok && Array.isArray(res.result)) {
      for (const upd of res.result) {
        updateOffset = upd.update_id + 1;

        if (upd.pre_checkout_query) {
          await tgApi('answerPreCheckoutQuery', {
            pre_checkout_query_id: upd.pre_checkout_query.id,
            ok: true,
          });
        }

        if (upd.message?.successful_payment) {
          const sp = upd.message.successful_payment;
          db.payments.push({
            userId: String(upd.message.from?.id || ''),
            payload: sp.invoice_payload,
            amount: sp.total_amount,
            currency: sp.currency,
            at: new Date().toISOString(),
          });
          saveDb();
        }

        if (upd.message?.text?.startsWith('/start')) {
          const from = upd.message.from;
          const uid = String(from.id);
          if (!db.players[uid]) {
            db.players[uid] = {
              userId: uid,
              name: from.first_name || 'Детектив',
              username: from.username || '',
              frame: 'brass',
              xp: 0,
              rating: 0,
              streak: 0,
              notificationsEnabled: true,
              referrals: [],
            };
            saveDb();
          }
          const today = getTodayCaseNumber();
          await tgApi('sendMessage', {
            chat_id: uid,
            text: `Добро пожаловать в <b>«УЛИКУ ДНЯ»</b>!\n\nСегодня доступно <b>Дело #${today}</b>. Жми кнопку ниже, чтобы выйти на след Главаря и взломать ежедневный сейф.`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [[{ text: `Начать Дело #${today}`, web_app: { url: WEBAPP_URL } }]],
            },
          });
        }
      }
    }
  } catch {
    // повторим через паузу
  }
  setTimeout(pollBotUpdates, 1200);
}

if (BOT_TOKEN) {
  console.log('[Bot] Запущен polling Telegram-бота...');
  pollBotUpdates();
} else {
  console.log('[Bot] BOT_TOKEN не задан — сервер работает в локальном режиме (API + статика).');
}

// Хелперы HTTP
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  // API: Публичная конфигурация
  if (url.pathname === '/api/config' && req.method === 'GET') {
    sendJson(res, 200, {
      botUsername: BOT_USERNAME,
      adsgramBlockId: ADSGRAM_BLOCK_ID,
      starsReady: Boolean(BOT_TOKEN),
      todayCase: getTodayCaseNumber(),
    });
    return;
  }

  // API: Таблица лидеров
  if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
    const tab = url.searchParams.get('tab') || 'alltime';
    const caseNumber = Number(url.searchParams.get('caseNumber') || getTodayCaseNumber());
    const allPlayers = Object.values(db.players);

    if (tab === 'daily') {
      const daily = allPlayers
        .filter((p) => p.todayCase === caseNumber && p.todayTimeSec != null)
        .sort((a, b) => (b.todayRating - a.todayRating) || (a.todayTimeSec - b.todayTimeSec))
        .slice(0, 50);
      sendJson(res, 200, { entries: daily });
      return;
    }

    const sorted = allPlayers
      .filter((p) => (p.rating || 0) > 0)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 50);
    sendJson(res, 200, { entries: sorted });
    return;
  }

  // API: Отправка результата дела
  if (url.pathname === '/api/score' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    if (!userId) {
      sendJson(res, 400, { error: 'userId required' });
      return;
    }

    const prev = db.players[userId] || { userId, notificationsEnabled: true, referrals: [] };
    const today = getTodayCaseNumber();
    db.players[userId] = {
      ...prev,
      userId,
      name: String(verifiedUser?.first_name || body.name || prev.name || 'Детектив').slice(0, 32),
      username: verifiedUser?.username || body.username || prev.username || '',
      frame: body.frame || prev.frame || 'brass',
      xp: Math.max(prev.xp || 0, Number(body.xp || 0)),
      rating: Math.max(prev.rating || 0, Number(body.rating || 0)),
      streak: Number(body.streak ?? prev.streak ?? 0),
      todayCase: body.todayTimeSec != null ? today : prev.todayCase,
      todayTimeSec: body.todayTimeSec != null ? Number(body.todayTimeSec) : prev.todayTimeSec,
      todayRating: body.todayRating ? Number(body.todayRating) : prev.todayRating || 0,
    };
    saveDb();
    sendJson(res, 200, { ok: true, player: db.players[userId] });
    return;
  }

  // API: Регистрация реферала
  if (url.pathname === '/api/referral' && req.method === 'POST') {
    const body = await readBody(req);
    const userId = String(body.userId || '');
    const referrerId = String(body.referrerId || '');
    if (userId && referrerId && userId !== referrerId) {
      const refPlayer = db.players[referrerId] || { userId: referrerId, name: 'Детектив', referrals: [], rating: 0, xp: 0 };
      if (!Array.isArray(refPlayer.referrals)) refPlayer.referrals = [];
      if (!refPlayer.referrals.includes(userId)) {
        refPlayer.referrals.push(userId);
        refPlayer.xp = (refPlayer.xp || 0) + 150;
        db.players[referrerId] = refPlayer;
        saveDb();

        if (BOT_TOKEN && /^\d+$/.test(referrerId)) {
          tgApi('sendMessage', {
            chat_id: referrerId,
            text: `Твой друг <b>${String(body.name || 'Детектив')}</b> присоединился к «УЛИКЕ ДНЯ»!\nНаграда: <b>+150 XP, +1 Щит серии и +2 Жетона Интуиции</b>.`,
            parse_mode: 'HTML',
          });
        }
      }
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  // API: Подписка на ежедневные пуши
  if (url.pathname === '/api/notifications' && req.method === 'POST') {
    const body = await readBody(req);
    const userId = String(body.userId || '');
    if (userId) {
      db.players[userId] = {
        ...(db.players[userId] || { userId, name: 'Детектив', rating: 0, xp: 0 }),
        notificationsEnabled: Boolean(body.enabled),
      };
      saveDb();
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  // API: Создание реального инвойса Telegram Stars (currency: "XTR")
  if (url.pathname === '/api/create-invoice' && req.method === 'POST') {
    const body = await readBody(req);
    const item = STARS_ITEMS[body.itemId];
    if (!item) {
      sendJson(res, 400, { error: 'Unknown itemId' });
      return;
    }
    if (!BOT_TOKEN) {
      sendJson(res, 503, { error: 'BOT_TOKEN not configured' });
      return;
    }

    const result = await tgApi('createInvoiceLink', {
      title: item.title,
      description: item.desc,
      payload: `${body.itemId}:${body.userId || 'anon'}:${Date.now()}`,
      provider_token: '',
      currency: 'XTR',
      prices: [{ label: item.title, amount: item.stars }],
    });

    if (result?.ok && result.result) {
      sendJson(res, 200, { invoiceUrl: result.result });
    } else {
      sendJson(res, 500, { error: result?.description || 'Failed to create invoice' });
    }
    return;
  }

  // Раздача статических файлов Mini App
  let relPath = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = path.normalize(path.join(ROOT_DIR, relPath));
  if (!safePath.startsWith(ROOT_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(safePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(safePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`[УЛИКА ДНЯ] Сервер запущен: http://localhost:${PORT}`);
});
