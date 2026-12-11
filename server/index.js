// server/index.js
// Единый сервер + Telegram-бот для «УЛИКА ДНЯ» (Node.js 18+, без внешних npm-зависимостей).
// Функции:
// 1. Раздача статики Mini App
// 2. Честная Таблица лидеров (/api/leaderboard, /api/score) — только реальные игроки!
// 3. Серверная верификация рефералов (/api/referral + /api/profile/sync + /start ref_...)
// 4. Атмосферные Telegram-уведомления: за 1 час до смены дела, при обновлении дела, напоминание при неактивности 2+ дня
// 5. Ограниченные бонус-ссылки на мини-игры после 10+ пройденных дней (/api/bonus/roll, /api/bonus/claim)
// 6. Реальные инвойсы Telegram Stars (XTR) через createInvoiceLink (/api/create-invoice)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(__dirname, 'data.json');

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
const BOT_TOKEN = (process.env.BOT_TOKEN || '').trim();
const BOT_USERNAME = (process.env.BOT_USERNAME || 'ulikadnya_bot').trim().replace(/^@/, '');
const WEBAPP_URL = (process.env.WEBAPP_URL || `http://localhost:${PORT}`).trim();
const ADSGRAM_BLOCK_ID = (process.env.ADSGRAM_BLOCK_ID || '64828').trim();
const ADSGRAM_TASK_BLOCK_ID = (process.env.ADSGRAM_TASK_BLOCK_ID || 'task-64829').trim();
const TG_CHANNEL_ID = (process.env.TG_CHANNEL_ID || '').trim(); // например @ulikadnya_news
const TG_CHANNEL_URL = (process.env.TG_CHANNEL_URL || '').trim();
const TIKTOK_URL = (process.env.TIKTOK_URL || '').trim();
const ADMIN_CHAT_ID = (process.env.ADMIN_CHAT_ID || '').trim();
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').trim();
const UPSTASH_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();

const REF_REQ_CASES = 3;
const REF_REQ_ADS = 2;
const REF_QUALIFY_STARS = 3.0;

// Дело #1 начинается с 11 декабря 2026 (единая смена дня в 00:00 МСК, синхронизировано с js/puzzleEngine.js)
const GAME_EPOCH_UTC = Date.UTC(2026, 11, 11);
const MSK_OFFSET_MS = 3 * 3600 * 1000;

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

const BONUS_MINIGAMES_POOL = [
  'wiretap_cipher',
  'chemical_lab',
  'lockpick_tumbler',
  'crime_scene',
  'uv_diary',
  'radio_tap',
  'fingerprint',
];

function getTodayCaseNumber(date = new Date()) {
  const msk = new Date(date.getTime() + MSK_OFFSET_MS);
  const currentDayUtc = Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate());
  return Math.max(1, Math.floor((currentDayUtc - GAME_EPOCH_UTC) / 86400000) + 1);
}

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      return {
        players: parsed.players || {},
        referredUsers: parsed.referredUsers || {}, // { [invitedUserId]: { referrerId, name, at, qualified, starsGenerated } }
        lastBroadcastCase: parsed.lastBroadcastCase || getTodayCaseNumber(),
        lastSoonAlertCase: parsed.lastSoonAlertCase || 0,
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
        bonusLinks: parsed.bonusLinks || {},
      };
    }
  } catch {
    // ignore corrupted file
  }
  return {
    players: {},
    referredUsers: {},
    lastBroadcastCase: getTodayCaseNumber(),
    lastSoonAlertCase: 0,
    payments: [],
    withdrawals: [],
    bonusLinks: {},
  };
}

let db = loadDb();
let upstashSaveTimer = null;

async function loadDbFromUpstash() {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) return;
  try {
    const resp = await fetch(`${UPSTASH_URL}/get/ulika_dnya_db_v1`, {
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json?.result) {
        const parsed = JSON.parse(json.result);
        db = {
          players: parsed.players || {},
          referredUsers: parsed.referredUsers || {},
          lastBroadcastCase: parsed.lastBroadcastCase || getTodayCaseNumber(),
          lastSoonAlertCase: parsed.lastSoonAlertCase || 0,
          payments: Array.isArray(parsed.payments) ? parsed.payments : [],
          withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
          bonusLinks: parsed.bonusLinks || {},
        };
        console.log('[DB] Загружена постоянная база из Upstash Redis');
      }
    }
  } catch (err) {
    console.warn('[DB] Upstash load error:', err.message);
  }
}

loadDbFromUpstash();

function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB] save failed:', err.message);
  }
  if (UPSTASH_URL && UPSTASH_TOKEN) {
    clearTimeout(upstashSaveTimer);
    upstashSaveTimer = setTimeout(async () => {
      try {
        await fetch(`${UPSTASH_URL}/set/ulika_dnya_db_v1`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
          body: JSON.stringify(db),
        });
      } catch (err) {
        console.warn('[DB] Upstash save error:', err.message);
      }
    }, 600);
  }
}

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

// 1) Депеша: вышло новое Дело дня #N (в 00:00)
async function broadcastNewDailyCase(caseNumber) {
  if (!BOT_TOKEN) return;
  const subscribers = Object.values(db.players).filter((p) => p.notificationsEnabled && /^\d+$/.test(String(p.userId)));
  console.log(`[Broadcast] Новое Дело #${caseNumber} -> ${subscribers.length} игроков`);

  for (const player of subscribers) {
    try {
      await tgApi('sendMessage', {
        chat_id: player.userId,
        text: `<b>ДЕПЕША ИЗ УЧАСТКА · ДЕЛО #${caseNumber}</b>\n\nНа следственный стол легло новое досье Синдиката, свежий кодовый сейф и новый Кроссворд дня.\n\nВычисли Главаря раньше остальных и закрепись в таблице лидеров!`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[{ text: `Открыть Дело #${caseNumber}`, web_app: { url: WEBAPP_URL } }]],
        },
      });
    } catch {
      // ignore blocked users
    }
  }
}

// 2) Депеша: за 1 час до обновления игры (23:00), тем кто ещё не закрыл сегодняшнее дело
async function broadcastClosingSoon(caseNumber) {
  if (!BOT_TOKEN) return;
  const targets = Object.values(db.players).filter(
    (p) => p.notificationsEnabled && /^\d+$/.test(String(p.userId)) && p.todayCase !== caseNumber
  );
  if (targets.length === 0) return;
  console.log(`[Broadcast] Скоро обновление Дела #${caseNumber} -> ${targets.length} игроков`);

  for (const player of targets) {
    try {
      await tgApi('sendMessage', {
        chat_id: player.userId,
        text: `<b>СРОЧНАЯ ТЕЛЕГРАММА · ОСТАЛСЯ 1 ЧАС</b>\n\nАрхив <b>Дела #${caseNumber}</b> закроется ровно в полночь. Успей выписать ордер на арест и сохранить свою серию расследований!`,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[{ text: `Успеть закрыть Дело #${caseNumber}`, web_app: { url: WEBAPP_URL } }]],
        },
      });
    } catch {
      // ignore
    }
  }
}

// 3) Напоминание игрокам, которые не заходили 2+ дня (раз в 3 дня)
async function sendInactivityReminders() {
  if (!BOT_TOKEN) return;
  const now = Date.now();
  const TWO_DAYS = 48 * 3600 * 1000;
  const THREE_DAYS = 72 * 3600 * 1000;
  const today = getTodayCaseNumber();

  for (const player of Object.values(db.players)) {
    if (!player.notificationsEnabled || !/^\d+$/.test(String(player.userId))) continue;
    const lastSeen = player.lastSeenAt || 0;
    const lastRemind = player.lastInactivityRemindAt || 0;
    if (lastSeen > 0 && now - lastSeen >= TWO_DAYS && now - lastRemind >= THREE_DAYS) {
      player.lastInactivityRemindAt = now;
      saveDb();
      try {
        await tgApi('sendMessage', {
          chat_id: player.userId,
          text: `<b>ВЫЗОВ В КАБИНЕТ СЫЩИКА</b>\n\nПока стол пустовал, Синдикат успел провернуть новые аферы. Сегодня на столе <b>Дело #${today}</b>, свежий Кроссворд дня и новый контракт Кампании.\n\nВозвращайся к расследованию!`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: 'Вернуться в участок', web_app: { url: WEBAPP_URL } }]],
          },
        });
      } catch {
        // ignore
      }
    }
  }
}

// Планировщик уведомлений (проверка раз в минуту)
setInterval(() => {
  const now = new Date();
  const today = getTodayCaseNumber(now);

  if (today > (db.lastBroadcastCase || 0)) {
    db.lastBroadcastCase = today;
    saveDb();
    broadcastNewDailyCase(today);
  }

  // За 1 час до полуночи (в 23:00)
  if (now.getHours() === 23 && (db.lastSoonAlertCase || 0) < today) {
    db.lastSoonAlertCase = today;
    saveDb();
    broadcastClosingSoon(today);
  }

  // Днём в 18:00 проверяем неактивных игроков
  if (now.getHours() === 18 && now.getMinutes() === 0) {
    sendInactivityReminders();
  }
}, 60_000);

// Регистрация реферала с ЖЁСТКОЙ проверкой: одного человека можно пригласить 1 раз и НАВСЕГДА!
function processReferral(userId, userName, referrerId) {
  if (!userId || !referrerId || userId === referrerId) {
    return { ok: false, verified: false, reason: 'invalid_pair' };
  }
  if (!db.referredUsers) db.referredUsers = {};

  // Если этот человек УЖЕ когда-либо был приглашён кем-то — навсегда блокируем повторное приглашение!
  if (db.referredUsers[userId] || db.players[userId]?.referredBy) {
    return { ok: true, verified: false, reason: 'already_referred_forever' };
  }

  const cleanName = String(userName || 'Детектив').slice(0, 32);
  const newcomer = db.players[userId] || {
    userId,
    name: cleanName,
    frame: 'brass',
    xp: 0,
    rating: 0,
    streak: 0,
    notificationsEnabled: true,
    referrals: [],
    referralNames: [],
    pendingRefRewards: 0,
    sessions: {},
    lastSeenAt: Date.now(),
  };

  // Записываем навсегда в глобальный реестр приглашённых
  db.referredUsers[userId] = {
    referrerId,
    name: cleanName,
    at: Date.now(),
  };
  newcomer.referredBy = referrerId;
  db.players[userId] = newcomer;

  const refPlayer = db.players[referrerId] || {
    userId: referrerId,
    name: 'Детектив',
    frame: 'brass',
    xp: 0,
    rating: 0,
    streak: 0,
    notificationsEnabled: true,
    referrals: [],
    referralNames: [],
    pendingRefRewards: 0,
    sessions: {},
    lastSeenAt: Date.now(),
  };
  if (!Array.isArray(refPlayer.referrals)) refPlayer.referrals = [];
  if (!Array.isArray(refPlayer.referralNames)) refPlayer.referralNames = [];

  if (!refPlayer.referrals.includes(userId)) {
    refPlayer.referrals.push(userId);
    refPlayer.referralNames.push(cleanName);
    refPlayer.pendingRefRewards = (refPlayer.pendingRefRewards || 0) + 1;
    refPlayer.xp = (refPlayer.xp || 0) + 150;
    db.players[referrerId] = refPlayer;
    saveDb();

    if (BOT_TOKEN && /^\d+$/.test(referrerId) && refPlayer.refNotificationsEnabled !== false) {
      tgApi('sendMessage', {
        chat_id: referrerId,
        text: `<b>НОВЫЙ НАПАРНИК В АГЕНТУРНОЙ СЕТИ</b>\n\n<b>${cleanName}</b> прибыл по твоей реферальной ссылке!\nНаграда зачислена в твоё удостоверение: <b>+150 XP, +1 Щит серии и +2 Жетона Интуиции</b> (всего друзей: ${refPlayer.referrals.length}).`,
        parse_mode: 'HTML',
      });
    }
    return { ok: true, verified: true, referrerCount: refPlayer.referrals.length };
  }

  saveDb();
  return { ok: true, verified: false, reason: 'duplicate' };
}

// Polling Telegram-бота
let updateOffset = 0;
async function pollBotUpdates() {
  if (!BOT_TOKEN) return;
  try {
    const res = await tgApi('getUpdates', {
      offset: updateOffset,
      timeout: 20,
      allowed_updates: ['message', 'pre_checkout_query'],
    });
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

        // === АДМИН-ПАНЕЛЬ В БОТЕ (доступна строго только ADMIN_CHAT_ID!) ===
        if (ADMIN_CHAT_ID && String(upd.message?.from?.id) === ADMIN_CHAT_ID && upd.message?.text) {
          const txt = upd.message.text.trim();
          if (txt === '/stats') {
            const all = Object.values(db.players);
            const active24h = all.filter((p) => (Date.now() - (p.lastSeenAt || 0)) <= 86400_000).length;
            const totalAds = all.reduce((s, p) => s + (p.adsWatchedTotal || 0), 0);
            const qualRefs = Object.values(db.referredUsers || {}).filter((r) => r.qualified).length;
            const pendingWd = (db.withdrawals || []).filter((w) => w.status === 'pending').length;
            await tgApi('sendMessage', {
              chat_id: ADMIN_CHAT_ID,
              text: `<b>СВОДКА «УЛИКА ДНЯ»</b>\n\nВсего игроков: <b>${all.length}</b>\nОнлайн за 24ч: <b>${active24h}</b>\nВсего реклам: <b>${totalAds}</b>\nАктивных рефералов: <b>${qualRefs}</b>\nЗаявок на вывод: <b>${pendingWd}</b>\n\nКоманды:\n<code>/broadcast текст</code> — рассылка\n<code>/give ID звёзды</code> — выдать бонус\n<code>/suspect ID</code> — проверка игрока\n<code>/clear ID</code> — снять проверку`,
              parse_mode: 'HTML',
            });
            continue;
          }
          if (txt.startsWith('/broadcast ')) {
            const msgText = txt.slice('/broadcast '.length).trim();
            const subs = Object.values(db.players).filter((p) => p.notificationsEnabled !== false && /^\d+$/.test(String(p.userId)));
            let sent = 0;
            for (const p of subs) {
              const r = await tgApi('sendMessage', { chat_id: p.userId, text: msgText, parse_mode: 'HTML' });
              if (r?.ok) sent += 1;
            }
            await tgApi('sendMessage', { chat_id: ADMIN_CHAT_ID, text: `Рассылка завершена: доставлено <b>${sent} / ${subs.length}</b>.`, parse_mode: 'HTML' });
            continue;
          }
          if (txt.startsWith('/give ')) {
            const [, targetId, amountStr] = txt.split(/\s+/);
            const amt = Number(amountStr);
            if (targetId && db.players[targetId] && Number.isFinite(amt) && amt > 0) {
              db.players[targetId].pendingStarsReward = Number(((db.players[targetId].pendingStarsReward || 0) + amt).toFixed(2));
              saveDb();
              await tgApi('sendMessage', {
                chat_id: targetId,
                text: `<b>СПЕЦ-ПРЕМИЯ ОТ КОМИССАРА!</b>\n\nТебе начислен персональный бонус: <b>+${amt} ★</b>. Зайди в игру, чтобы забрать его в «Удостоверении»!`,
                parse_mode: 'HTML',
              });
              await tgApi('sendMessage', { chat_id: ADMIN_CHAT_ID, text: `Выдано +${amt} ★ игроку ${targetId}.` });
            } else {
              await tgApi('sendMessage', { chat_id: ADMIN_CHAT_ID, text: 'Формат: /give <userId> <сумма>' });
            }
            continue;
          }
          if (txt.startsWith('/suspect ')) {
            const targetId = txt.split(/\s+/)[1];
            const pl = db.players[targetId];
            if (pl) {
              pl.flaggedForReview = true;
              saveDb();
              await tgApi('sendMessage', {
                chat_id: ADMIN_CHAT_ID,
                text: `<b>ИГРОК ПОСТАВЛЕН НА ПРОВЕРКУ</b>\nID: <code>${targetId}</code> (${pl.name})\nБаланс: ${pl.starsBalance || 0} ★ | Дел: ${pl.totalSolved || 0} | Реклам: ${pl.adsWatchedTotal || 0} | Рефералов: ${(pl.referrals || []).length}\nВывод заблокирован до команды <code>/clear ${targetId}</code>.`,
                parse_mode: 'HTML',
              });
            }
            continue;
          }
          if (txt.startsWith('/clear ')) {
            const targetId = txt.split(/\s+/)[1];
            if (db.players[targetId]) {
              db.players[targetId].flaggedForReview = false;
              saveDb();
              await tgApi('sendMessage', { chat_id: ADMIN_CHAT_ID, text: `Проверка с игрока ${targetId} снята — вывод снова доступен.` });
            }
            continue;
          }
        }

        if (upd.message?.text?.startsWith('/testnotify')) {
          const uid = String(upd.message.from.id);
          const today = getTodayCaseNumber();
          await tgApi('sendMessage', {
            chat_id: uid,
            text: `<b>[ТЕСТ] ДЕПЕША ИЗ УЧАСТКА · ДЕЛО #${today}</b>\n\nНа следственный стол легло новое досье Синдиката, свежий кодовый сейф и новый Кроссворд дня.`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [[{ text: `Открыть Дело #${today}`, web_app: { url: WEBAPP_URL } }]],
            },
          });
          await tgApi('sendMessage', {
            chat_id: uid,
            text: `<b>[ТЕСТ] СРОЧНАЯ ТЕЛЕГРАММА · ОСТАЛСЯ 1 ЧАС</b>\n\nАрхив <b>Дела #${today}</b> закроется ровно в полночь. Успей выписать ордер на арест и сохранить серию!`,
            parse_mode: 'HTML',
          });
          await tgApi('sendMessage', {
            chat_id: uid,
            text: `<b>[ТЕСТ] ВЫЗОВ В КАБИНЕТ СЫЩИКА</b>\n\nПока стол пустовал, Синдикат провернул новые аферы. Возвращайся к расследованию — тебя ждёт Дело #${today} и Кроссворд дня!`,
            parse_mode: 'HTML',
          });
          continue;
        }

        if (upd.message?.text?.startsWith('/start')) {
          const from = upd.message.from;
          const uid = String(from.id);
          const payload = upd.message.text.split(/\s+/)[1] || '';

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
              referralNames: [],
              pendingRefRewards: 0,
              lastSeenAt: Date.now(),
            };
          } else {
            db.players[uid].lastSeenAt = Date.now();
          }

          if (payload.startsWith('ref_')) {
            const refId = payload.slice(4).trim();
            processReferral(uid, from.first_name || 'Детектив', refId);
          }

          saveDb();
          const today = getTodayCaseNumber();
          const targetUrl = payload ? `${WEBAPP_URL}?startapp=${encodeURIComponent(payload)}` : WEBAPP_URL;
          await tgApi('sendMessage', {
            chat_id: uid,
            text: `Добро пожаловать в <b>«УЛИКУ ДНЯ»</b>!\n\nСегодня на столе <b>Дело #${today}</b>. Распутай красную нить Синдиката, вычисли Главаря, взломай сейф и разгадай Кроссворд дня.`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [[{ text: `Открыть Дело #${today}`, web_app: { url: targetUrl } }]],
            },
          });
        }
      }
    }
  } catch {
    // retry after pause
  }
  setTimeout(pollBotUpdates, 1200);
}

if (BOT_TOKEN) {
  console.log('[Bot] Запущен polling Telegram-бота...');
  pollBotUpdates();
} else {
  console.log('[Bot] BOT_TOKEN не задан — сервер работает в режиме API + статика.');
}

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
      version: '7.3',
      botUsername: BOT_USERNAME,
      adsgramBlockId: ADSGRAM_BLOCK_ID,
      adsgramTaskBlockId: ADSGRAM_TASK_BLOCK_ID,
      starsReady: Boolean(BOT_TOKEN),
      todayCase: getTodayCaseNumber(),
      tgChannelUrl: TG_CHANNEL_URL,
      tgChannelConfigured: Boolean(TG_CHANNEL_ID && BOT_TOKEN),
      tiktokUrl: TIKTOK_URL,
      refReqCases: REF_REQ_CASES,
      refReqAds: REF_REQ_ADS,
      refQualifyStars: REF_QUALIFY_STARS,
    });
    return;
  }

  // API: Синхронизация профиля (рефералы, награды, lastSeenAt)
  if (url.pathname === '/api/profile/sync' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    if (!userId) {
      sendJson(res, 400, { error: 'userId required' });
      return;
    }

    const prev = db.players[userId] || {
      userId,
      name: String(verifiedUser?.first_name || body.name || 'Детектив').slice(0, 32),
      username: verifiedUser?.username || body.username || '',
      frame: body.frame || 'brass',
      xp: Number(body.xp || 0),
      rating: Number(body.rating || 0),
      streak: Number(body.streak || 0),
      daysSolved: Number(body.daysSolved || 0),
      notificationsEnabled: true,
      referrals: [],
      referralNames: [],
      pendingRefRewards: 0,
    };

    const pendingRewards = prev.pendingRefRewards || 0;
    const pendingStars = Number(prev.pendingStarsReward || 0);
    prev.pendingRefRewards = 0;
    prev.pendingStarsReward = 0;
    prev.lastSeenAt = Date.now();
    if (body.name) prev.name = String(verifiedUser?.first_name || body.name).slice(0, 32);
    if (body.frame) prev.frame = body.frame;
    if (body.xp != null) prev.xp = Math.max(prev.xp || 0, Number(body.xp));
    if (body.rating != null) prev.rating = Math.max(prev.rating || 0, Number(body.rating));
    if (body.streak != null) prev.streak = Number(body.streak);
    if (body.daysSolved != null) prev.daysSolved = Math.max(prev.daysSolved || 0, Number(body.daysSolved));
    if (body.totalSolved != null) prev.totalSolved = Math.max(prev.totalSolved || 0, Number(body.totalSolved));
    if (body.adsWatchedTotal != null) {
      const prevAds = prev.adsWatchedTotal || 0;
      // Античит: запрещаем накручивать больше +3 реклам за один sync-запрос
      const rawNextAds = Number(body.adsWatchedTotal);
      const nextAds = Number.isFinite(rawNextAds) ? Math.min(prevAds + 3, Math.max(prevAds, Math.floor(rawNextAds))) : prevAds;
      const deltaAds = nextAds - prevAds;
      prev.adsWatchedTotal = nextAds;

      // Если игрок — квалифицированный реферал и посмотрел рекламу, его пригласивший получает 25% доли (~0.04 ★ за рекламу)
      const refRec = db.referredUsers?.[userId];
      if (deltaAds > 0 && refRec && refRec.qualified && db.players[refRec.referrerId]) {
        const share = Number((deltaAds * 0.04).toFixed(2));
        refRec.starsGenerated = Number(((refRec.starsGenerated || 0) + share).toFixed(2));
        db.players[refRec.referrerId].pendingStarsReward = Number(
          ((db.players[refRec.referrerId].pendingStarsReward || 0) + share).toFixed(2)
        );
      }
    }
    if (body.starsBalance != null) {
      // Античит: не даём подменить баланс в localStorage на +999 ★ за один запрос!
      const prevBal = Number(prev.starsBalance || 0);
      const reqBal = Number(body.starsBalance);
      if (Number.isFinite(reqBal) && reqBal >= 0) {
        const capped = Math.min(reqBal, Number((prevBal + 4.5 + pendingStars).toFixed(2)));
        prev.starsBalance = Number(Math.max(prevBal, capped).toFixed(2));
      }
    }

    // Проверяем квалификацию игрока как реферала (антифрод: нужно 3 дела + 3 рекламы!)
    const myRefRec = db.referredUsers?.[userId];
    if (
      myRefRec &&
      !myRefRec.qualified &&
      (prev.totalSolved || 0) >= REF_REQ_CASES &&
      (prev.adsWatchedTotal || 0) >= REF_REQ_ADS
    ) {
      myRefRec.qualified = true;
      myRefRec.starsGenerated = Number(((myRefRec.starsGenerated || 0) + REF_QUALIFY_STARS).toFixed(2));
      const inviter = db.players[myRefRec.referrerId];
      if (inviter) {
        inviter.pendingStarsReward = Number(((inviter.pendingStarsReward || 0) + REF_QUALIFY_STARS).toFixed(2));
        if (BOT_TOKEN && /^\d+$/.test(myRefRec.referrerId) && inviter.refNotificationsEnabled !== false) {
          tgApi('sendMessage', {
            chat_id: myRefRec.referrerId,
            text: `<b>НАПАРНИК ПРОШЁЛ КВАЛИФИКАЦИЮ!</b>\n\n<b>${prev.name}</b> раскрыл ${REF_REQ_CASES} дела и посмотрел ${REF_REQ_ADS} реклам.\nТебе начислено <b>+${REF_QUALIFY_STARS} ★</b> + 25% от его дальнейшей рекламной активности!`,
            parse_mode: 'HTML',
          });
        }
      }
    }

    // Постоянная фоновая перепроверка подписки на TG-канал (раз в 10 минут)
    if (BOT_TOKEN && TG_CHANNEL_ID && /^\d+$/.test(userId) && Date.now() - (prev.lastTgCheckAt || 0) > 600_000) {
      prev.lastTgCheckAt = Date.now();
      const chk = await tgApi('getChatMember', { chat_id: TG_CHANNEL_ID, user_id: Number(userId) });
      const st = chk?.result?.status || '';
      prev.tgSubscribed = ['member', 'administrator', 'creator'].includes(st);
    }

    db.players[userId] = prev;
    saveDb();

    // Собираем детальную таблицу рефералов для окна «Агентурная сеть»
    const referralDetails = (Array.isArray(prev.referrals) ? prev.referrals : []).map((rid) => {
      const rp = db.players[rid] || {};
      const rec = db.referredUsers?.[rid] || {};
      return {
        userId: rid,
        name: rp.name || rec.name || 'Детектив',
        casesSolved: rp.totalSolved || 0,
        adsWatched: rp.adsWatchedTotal || 0,
        reqCases: REF_REQ_CASES,
        reqAds: REF_REQ_ADS,
        qualified: Boolean(rec.qualified),
        starsEarned: Number(rec.starsGenerated || 0),
      };
    });

    sendJson(res, 200, {
      ok: true,
      referralsCount: referralDetails.length,
      referralNames: Array.isArray(prev.referralNames) ? prev.referralNames.slice(-15) : [],
      referralDetails,
      pendingRefRewards: pendingRewards,
      pendingStarsReward: pendingStars,
      tgSubscribed: prev.tgSubscribed !== false,
      flaggedForReview: Boolean(prev.flaggedForReview),
      referredBy: (db.referredUsers && db.referredUsers[userId]?.referrerId) || prev.referredBy || null,
      sessions: prev.sessions || {},
      activeBonusLink: prev.activeBonusLink && prev.activeBonusLink.expiresAt > Date.now() ? prev.activeBonusLink : null,
    });
    return;
  }

  // API: Проверка подписки на Telegram-канал (через Bot API getChatMember)
  if (url.pathname === '/api/task/check-tg' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    if (!BOT_TOKEN || !TG_CHANNEL_ID) {
      sendJson(res, 200, { ok: false, subscribed: false, error: 'Канал ещё не привязан в настройках сервера (TG_CHANNEL_ID)' });
      return;
    }
    const resCheck = await tgApi('getChatMember', { chat_id: TG_CHANNEL_ID, user_id: Number(userId) });
    const status = resCheck?.result?.status || '';
    const subscribed = ['member', 'administrator', 'creator'].includes(status);
    sendJson(res, 200, { ok: true, subscribed });
    return;
  }

  // API: Заявка на вывод Звёзд подарком Telegram (15 ★ / 25 ★ / 50 ★)
  if (url.pathname === '/api/withdraw/request' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    const starsCost = Number(body.stars || 0);
    const giftName = String(body.giftName || 'Подарок Telegram').slice(0, 48);
    if (!userId || ![15, 25, 50].includes(starsCost)) {
      sendJson(res, 400, { ok: false, error: 'Неверная сумма вывода (доступно 15, 25 или 50 ★)' });
      return;
    }
    const player = db.players[userId];
    if (!player || Number(player.starsBalance || 0) < starsCost) {
      sendJson(res, 200, { ok: false, error: 'Недостаточно Звёзд на балансе' });
      return;
    }
    if (player.flaggedForReview) {
      sendJson(res, 200, { ok: false, error: 'Аккаунт находится на дополнительной проверке безопасности' });
      return;
    }
    // Постоянная проверка подписки на TG-канал перед выводом подарка!
    if (BOT_TOKEN && TG_CHANNEL_ID && /^\d+$/.test(userId)) {
      const chk = await tgApi('getChatMember', { chat_id: TG_CHANNEL_ID, user_id: Number(userId) });
      const st = chk?.result?.status || '';
      const subOk = ['member', 'administrator', 'creator'].includes(st);
      player.tgSubscribed = subOk;
      if (!subOk) {
        saveDb();
        sendJson(res, 200, { ok: false, error: 'Для вывода подарка нужно быть подписанным на Telegram-канал игры!' });
        return;
      }
    }
    const qualRefs = (player.referrals || []).filter((rid) => db.referredUsers?.[rid]?.qualified).length;
    if ((player.adsWatchedTotal || 0) < 5 && qualRefs < 2) {
      sendJson(res, 200, {
        ok: false,
        error: `Для защиты от ботов перед первым выводом нужно посмотреть 5 реклам (сейчас ${player.adsWatchedTotal || 0}/5) или пригласить 2 активных друзей`,
      });
      return;
    }
    // Античит-проверка реалистичности баланса перед выводом
    const maxPlausible = (player.totalSolved || 0) * 1.2 + (player.adsWatchedTotal || 0) * 0.6 + qualRefs * 5.0 + 7.0;
    if (Number(player.starsBalance || 0) > maxPlausible + 5) {
      sendJson(res, 200, { ok: false, error: 'Проверка безопасности: баланс не соответствует игровой активности' });
      return;
    }
    player.starsBalance = Number((player.starsBalance - starsCost).toFixed(2));
    if (!Array.isArray(db.withdrawals)) db.withdrawals = [];
    const reqObj = {
      id: `wd_${Date.now()}`,
      userId,
      name: player.name || 'Детектив',
      username: player.username || '',
      stars: starsCost,
      giftName,
      status: 'pending',
      at: new Date().toISOString(),
    };
    db.withdrawals.push(reqObj);
    saveDb();

    if (BOT_TOKEN && ADMIN_CHAT_ID) {
      tgApi('sendMessage', {
        chat_id: ADMIN_CHAT_ID,
        text: `<b>ЗАЯВКА НА ВЫВОД ПОДАРКОМ</b>\n\nИгрок: <b>${reqObj.name}</b> (@${reqObj.username || 'нет'}, ID: <code>${userId}</code>)\nПодарок: <b>${giftName} (${starsCost} ★)</b>\nДел: ${player.totalSolved || 0} | Реклам: ${player.adsWatchedTotal || 0} | Рефералов: ${(player.referrals || []).length}`,
        parse_mode: 'HTML',
      });
    }
    sendJson(res, 200, { ok: true, newBalance: player.starsBalance, request: reqObj });
    return;
  }

  // API: Сохранение активной сессии на сервере (синхронизация карточек и таймера между ПК и телефоном!)
  if (url.pathname === '/api/session/save' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    const sessionKey = String(body.sessionKey || '');
    if (!userId || !sessionKey || !body.session) {
      sendJson(res, 400, { ok: false });
      return;
    }

    const player = db.players[userId] || {
      userId,
      name: String(verifiedUser?.first_name || body.name || 'Детектив').slice(0, 32),
      frame: 'brass',
      xp: 0,
      rating: 0,
      streak: 0,
      notificationsEnabled: true,
      referrals: [],
      referralNames: [],
      pendingRefRewards: 0,
      sessions: {},
    };
    if (!player.sessions || typeof player.sessions !== 'object') player.sessions = {};

    if (body.clear) {
      delete player.sessions[sessionKey];
    } else {
      player.sessions[sessionKey] = {
        ...body.session,
        savedAt: Date.now(),
      };
      // Храним максимум 8 последних сессий
      const keys = Object.keys(player.sessions);
      if (keys.length > 8) {
        keys
          .sort((a, b) => (player.sessions[a].savedAt || 0) - (player.sessions[b].savedAt || 0))
          .slice(0, keys.length - 8)
          .forEach((k) => delete player.sessions[k]);
      }
    }
    player.lastSeenAt = Date.now();
    db.players[userId] = player;
    saveDb();
    sendJson(res, 200, { ok: true });
    return;
  }

  // API: Честная Таблица лидеров (ТОЛЬКО реальные игроки)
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

    const prev = db.players[userId] || { userId, notificationsEnabled: true, referrals: [], referralNames: [], pendingRefRewards: 0 };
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
      daysSolved: Math.max(prev.daysSolved || 0, Number(body.daysSolved || 0)),
      todayCase: body.todayTimeSec != null ? today : prev.todayCase,
      todayTimeSec: body.todayTimeSec != null ? Number(body.todayTimeSec) : prev.todayTimeSec,
      todayRating: body.todayRating ? Number(body.todayRating) : prev.todayRating || 0,
      lastSeenAt: Date.now(),
    };
    saveDb();
    sendJson(res, 200, { ok: true, player: db.players[userId] });
    return;
  }

  // API: Регистрация и верификация реферала (1 раз на человека навсегда!)
  if (url.pathname === '/api/referral' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    // Если передан initData и задан BOT_TOKEN — берём проверенный ID из подписи, иначе fallback на userId
    const userId = String(verifiedUser?.id || body.userId || '');
    const userName = verifiedUser?.first_name || body.name || 'Детектив';
    const referrerId = String(body.referrerId || '').trim();
    const result = processReferral(userId, userName, referrerId);
    sendJson(res, 200, result);
    return;
  }

  // API: Розыгрыш ограниченной бонус-ссылки после 10+ пройденных дней (п. 16)
  if (url.pathname === '/api/bonus/roll' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    const daysSolved = Number(body.daysSolved || 0);
    if (!userId || daysSolved < 10) {
      sendJson(res, 200, { ok: true, granted: false });
      return;
    }

    const player = db.players[userId] || { userId, name: 'Детектив', daysSolved };
    const milestone = Math.floor(daysSolved / 10) * 10;
    if ((player.lastBonusMilestone || 0) >= milestone) {
      sendJson(res, 200, { ok: true, granted: false });
      return;
    }

    player.lastBonusMilestone = milestone;
    // Рандомно (~45% игроков, прошедших 10+ дней) получают секретную ссылку на мини-игру с увеличенной наградой
    const wonDrop = Math.random() < 0.45;
    if (!wonDrop) {
      db.players[userId] = player;
      saveDb();
      sendJson(res, 200, { ok: true, granted: false });
      return;
    }

    const token = crypto.randomBytes(5).toString('hex');
    const gameType = BONUS_MINIGAMES_POOL[Math.floor(Math.random() * BONUS_MINIGAMES_POOL.length)];
    const maxActivations = 3 + Math.floor(Math.random() * 3); // 3..5 активаций
    const expiresAt = Date.now() + 24 * 3600 * 1000;
    const linkObj = {
      token,
      gameType,
      ownerId: userId,
      maxActivations,
      claimedBy: [],
      expiresAt,
      url: `https://t.me/${BOT_USERNAME}?startapp=bonus_${token}_${gameType}`,
    };

    db.bonusLinks[token] = linkObj;
    player.activeBonusLink = { token, gameType, url: linkObj.url, maxActivations, expiresAt };
    db.players[userId] = player;
    saveDb();

    if (BOT_TOKEN && /^\d+$/.test(userId)) {
      tgApi('sendMessage', {
        chat_id: userId,
        text: `<b>СЕКРЕТНЫЙ ВЫЗОВ СИНДИКАТА (×3 НАГРАДА!)</b>\n\nЗа ${daysSolved} раскрытых дней тебе выпал ограниченный доступ к спец-экспертизе!\nЛимит активаций ссылки: <b>${maxActivations}</b> (действует 24 часа).\nМожешь пройти сам и поделиться с напарниками:\n${linkObj.url}`,
        parse_mode: 'HTML',
      });
    }

    sendJson(res, 200, { ok: true, granted: true, bonusLink: player.activeBonusLink });
    return;
  }

  // API: Активация ограниченной бонус-ссылки
  if (url.pathname === '/api/bonus/claim' && req.method === 'POST') {
    const body = await readBody(req);
    const verifiedUser = verifyInitData(body.initData);
    const userId = String(verifiedUser?.id || body.userId || '');
    const token = String(body.token || '').trim();
    const link = db.bonusLinks[token];

    if (!link) {
      sendJson(res, 200, { ok: false, error: 'Секретная ссылка не найдена или недействительна' });
      return;
    }
    if (Date.now() > link.expiresAt) {
      sendJson(res, 200, { ok: false, error: 'Срок действия секретной ссылки истёк (24 ч)' });
      return;
    }
    if (link.claimedBy.includes(userId)) {
      sendJson(res, 200, { ok: false, error: 'Ты уже использовал эту секретную ссылку' });
      return;
    }
    if (link.claimedBy.length >= link.maxActivations) {
      sendJson(res, 200, { ok: false, error: `Лимит активаций исчерпан (${link.maxActivations}/${link.maxActivations})` });
      return;
    }

    link.claimedBy.push(userId);
    saveDb();
    sendJson(res, 200, {
      ok: true,
      gameType: link.gameType,
      remaining: link.maxActivations - link.claimedBy.length,
      maxActivations: link.maxActivations,
      rewardMultiplier: 3,
    });
    return;
  }

  // API: Подписка на пуши (общие и отдельный мут реферальных уведомлений)
  if (url.pathname === '/api/notifications' && req.method === 'POST') {
    const body = await readBody(req);
    const userId = String(body.userId || '');
    if (userId) {
      const prev = db.players[userId] || { userId, name: 'Детектив', rating: 0, xp: 0 };
      db.players[userId] = {
        ...prev,
        notificationsEnabled: body.enabled !== undefined ? Boolean(body.enabled) : prev.notificationsEnabled !== false,
        refNotificationsEnabled:
          body.refNotificationsEnabled !== undefined
            ? Boolean(body.refNotificationsEnabled)
            : prev.refNotificationsEnabled !== false,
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
  const noCacheExts = new Set(['.html', '.css', '.js', '.json']);
  const headers = {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    ...(noCacheExts.has(ext)
      ? { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
      : { 'Cache-Control': 'public, max-age=86400' }),
  };
  res.writeHead(200, headers);
  fs.createReadStream(safePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`[УЛИКА ДНЯ] Сервер запущен: http://localhost:${PORT}`);
});
