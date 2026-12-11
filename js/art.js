// js/art.js
// Гравюрные иллюстрации персонажей (PNG с прозрачным фоном) + кастомные UI SVG-иконки
// + кинематографичный Canvas-фон с пылинками в свете настольной лампы и искрами дедукции.

const SVG_ATTRS =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const UI_ICONS = {
  // Металлический жетон репутации (детективный щит)
  badge: `<svg ${SVG_ATTRS}><path d="M12 2.4L4.4 5.3v6.2c0 4.7 3.1 8.5 7.6 10.1 4.5-1.6 7.6-5.4 7.6-10.1V5.3L12 2.4z" fill="currentColor" fill-opacity="0.22"/><path d="M12 7.6l1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4L12 7.6z" fill="currentColor" fill-opacity="0.58"/></svg>`,

  // Металлический зажим-биндер для бумажного листа улики
  binderClip: `<svg viewBox="0 0 40 28" fill="none" aria-hidden="true">
    <path d="M13 12V7.5C13 4.2 15.8 1.5 20 1.5C24.2 1.5 27 4.2 27 7.5V12" stroke="#C9B79C" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M15.5 12V8C15.5 5.6 17.5 3.8 20 3.8C22.5 3.8 24.5 5.6 24.5 8V12" stroke="#5A4B3C" stroke-width="1.2" stroke-linecap="round"/>
    <rect x="6" y="10" width="28" height="15" rx="2.5" fill="url(#clipGrad)" stroke="#231912" stroke-width="1.3"/>
    <line x1="9" y1="14" x2="31" y2="14" stroke="rgba(255,235,200,0.32)" stroke-width="1"/>
    <line x1="9" y1="21.5" x2="31" y2="21.5" stroke="rgba(0,0,0,0.45)" stroke-width="1.2"/>
    <defs>
      <linearGradient id="clipGrad" x1="20" y1="10" x2="20" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#6E5A48"/>
        <stop offset="0.45" stop-color="#3E3026"/>
        <stop offset="1" stop-color="#221913"/>
      </linearGradient>
    </defs>
  </svg>`,

  // Лупа лаборатории
  magnifier: `<svg ${SVG_ATTRS}><circle cx="10.5" cy="10.5" r="6.5" fill="currentColor" fill-opacity="0.14"/><path d="M20 20l-4.6-4.6"/><path d="M8.5 10.5h4"/><path d="M10.5 8.5v4"/></svg>`,

  // Архив дел (картотека)
  archive: `<svg ${SVG_ATTRS}><rect x="3" y="4" width="18" height="5" rx="1.5" fill="currentColor" fill-opacity="0.18"/><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9"/><path d="M10 13.5h4"/></svg>`,

  // Звук вкл
  soundOn: `<svg ${SVG_ATTRS}><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" fill-opacity="0.2"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>`,

  // Звук выкл
  soundOff: `<svg ${SVG_ATTRS}><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" fill-opacity="0.14"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>`,

  // Замок закрыт
  lock: `<svg ${SVG_ATTRS}><rect x="5" y="11" width="14" height="9.5" rx="2.2" fill="currentColor" fill-opacity="0.18"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/><circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none"/></svg>`,

  // Замок открыт
  unlock: `<svg ${SVG_ATTRS}><rect x="5" y="11" width="14" height="9.5" rx="2.2" fill="currentColor" fill-opacity="0.18"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/></svg>`,

  // Печать «Чист»
  clean: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.16"/><path d="M8.4 12.2l2.4 2.4 4.8-5.1"/></svg>`,

  // Отпечаток / метка «Улика»
  evidence: `<svg ${SVG_ATTRS}><path d="M12 3.2a8.8 8.8 0 0 1 8.2 5.6"/><path d="M3.8 8.8A8.8 8.8 0 0 1 12 3.2"/><path d="M6.6 19.2A7.8 7.8 0 0 1 4.2 13a7.8 7.8 0 0 1 15.6 0c0 2.4-.8 4.6-2.1 6.2"/><path d="M8.7 17.4A4.3 4.3 0 0 1 7.7 13a4.3 4.3 0 0 1 8.6 0c0 2.3-.7 4.2-1.7 5.8"/><path d="M12 11.5v5.3"/></svg>`,

  // Шеринг
  share: `<svg ${SVG_ATTRS}><circle cx="18" cy="5.5" r="2.5" fill="currentColor" fill-opacity="0.22"/><circle cx="6" cy="12" r="2.5" fill="currentColor" fill-opacity="0.22"/><circle cx="18" cy="18.5" r="2.5" fill="currentColor" fill-opacity="0.22"/><path d="M8.2 10.8l7.6-4.1"/><path d="M8.2 13.2l7.6 4.1"/></svg>`,

  // Звезда VIP / Telegram Stars
  star: `<svg ${SVG_ATTRS}><path d="M12 3l2.6 5.4 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8L12 3z" fill="currentColor" fill-opacity="0.28"/></svg>`,

  // Закрыть
  close: `<svg ${SVG_ATTRS}><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>`,

  // Обновить / начать заново
  refresh: `<svg ${SVG_ATTRS}><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 21v-5h5"/></svg>`,

  // Таймер
  clock: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14"/><path d="M12 7v5l3 2"/></svg>`,

  // Воспроизведение / реклама
  play: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14"/><path d="M10 8.5l6 3.5-6 3.5v-7z" fill="currentColor" fill-opacity="0.48"/></svg>`,

  // Вспышка Интуиции / Озарение (лампа)
  insight: `<svg ${SVG_ATTRS}><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.4 1.5 2.4h4.6c.2-1 .8-1.8 1.5-2.4A6 6 0 0 0 12 3z" fill="currentColor" fill-opacity="0.22"/></svg>`,

  // Ордер на арест / прицел Главаря
  warrant: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="8" fill="currentColor" fill-opacity="0.14"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/></svg>`,

  // Ночное дежурство (луна)
  moon: `<svg ${SVG_ATTRS}><path d="M20.4 14.8A8.5 8.5 0 0 1 9.2 3.6a8.5 8.5 0 1 0 11.2 11.2z" fill="currentColor" fill-opacity="0.22"/></svg>`,

  // Удостоверение детектива / Карьера
  dossier: `<svg ${SVG_ATTRS}><rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="currentColor" fill-opacity="0.16"/><circle cx="9" cy="10.5" r="2.1"/><path d="M6.2 15.8a3.2 3.2 0 0 1 5.6 0"/><path d="M14 9.5h4"/><path d="M14 13h3.2"/></svg>`,

  // Медаль / Награда
  medal: `<svg ${SVG_ATTRS}><circle cx="12" cy="14" r="5.5" fill="currentColor" fill-opacity="0.24"/><path d="M8.5 3.5L10.5 9"/><path d="M15.5 3.5L13.5 9"/><path d="M12 11.6l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3.8-1.6z" fill="currentColor" fill-opacity="0.55"/></svg>`,

  // Кубок / Таблица лидеров
  trophy: `<svg ${SVG_ATTRS}><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="currentColor" fill-opacity="0.2"/><path d="M7 6H4.5a2 2 0 0 0 0 4H7"/><path d="M17 6h2.5a2 2 0 0 1 0 4H17"/><path d="M12 14v4"/><path d="M8.5 20h7"/></svg>`,

  // Сейф Синдиката (мини-игра)
  safe: `<svg ${SVG_ATTRS}><rect x="3.5" y="4" width="17" height="16" rx="2.2" fill="currentColor" fill-opacity="0.16"/><circle cx="12" cy="12" r="3.6"/><path d="M12 8.4V12l2.4 1.5"/><path d="M7 20v1.5"/><path d="M17 20v1.5"/></svg>`,

  // Ателье / Стили (кисть/палитра)
  palette: `<svg ${SVG_ATTRS}><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1-2-2 2 2 0 0 1 2-2h4a5 5 0 0 0 5-5c0-2.2-2-4-9-4z" fill="currentColor" fill-opacity="0.18"/><circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="7.5" r="1" fill="currentColor" stroke="none"/></svg>`,

  // Щит серии
  shield: `<svg ${SVG_ATTRS}><path d="M12 2.8L4.8 5.6v5.8c0 4.5 3 8.1 7.2 9.8 4.2-1.7 7.2-5.3 7.2-9.8V5.6L12 2.8z" fill="currentColor" fill-opacity="0.22"/><path d="M9.2 12.2l2 2 3.8-4.2"/></svg>`,

  // Дуэль / Вызов другу
  swords: `<svg ${SVG_ATTRS}><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M9.5 17.5L21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6"/><path d="M8 16l-4 4"/></svg>`,

  // Напарники / Рефералы
  users: `<svg ${SVG_ATTRS}><circle cx="9" cy="8.5" r="3" fill="currentColor" fill-opacity="0.18"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M16 14.2a4.5 4.5 0 0 1 4.5 4.8"/></svg>`,

  // Уведомления (колокольчик)
  bell: `<svg ${SVG_ATTRS}><path d="M18 15H6c1.2-1.4 1.8-3.2 1.8-5.5a4.2 4.2 0 1 1 8.4 0c0 2.3.6 4.1 1.8 5.5z" fill="currentColor" fill-opacity="0.2"/><path d="M10 18.5a2.2 2.2 0 0 0 4 0"/></svg>`,

  // Хардкор / Огонь
  flame: `<svg ${SVG_ATTRS}><path d="M12 3c.5 3-2 4.8-2 7.5a3.5 3.5 0 0 0 7 0c0-2.2-1.2-4.2-2.8-5.8C16.8 6.5 19 9.2 19 12.5A7 7 0 0 1 5 12.5C5 8.5 8 5.4 12 3z" fill="currentColor" fill-opacity="0.25"/></svg>`,

  // Настройки (латунная шестерёнка)
  settings: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="3.2" fill="currentColor" fill-opacity="0.22"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 .92-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51.92H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,

  // Вибрация / Тактильный отклик
  vibrate: `<svg ${SVG_ATTRS}><rect x="7" y="4" width="10" height="16" rx="2" fill="currentColor" fill-opacity="0.18"/><path d="M3.5 8.5v7"/><path d="M20.5 8.5v7"/><line x1="11" y1="17" x2="13" y2="17"/></svg>`,

  // Искры / Анимация пыли
  sparkles: `<svg ${SVG_ATTRS}><path d="M12 3l1.6 4.8L18.4 9.4l-4.8 1.6L12 15.8l-1.6-4.8-4.8-1.6 4.8-1.6L12 3z" fill="currentColor" fill-opacity="0.24"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="currentColor" fill-opacity="0.4"/></svg>`,

  // Разбитый жетон (Поражение)
  brokenBadge: `<svg ${SVG_ATTRS}><path d="M12 2.4L4.4 5.3v6.2c0 4.7 3.1 8.5 7.6 10.1 4.5-1.6 7.6-5.4 7.6-10.1V5.3L12 2.4z" fill="currentColor" fill-opacity="0.16"/><path d="M13.5 5.2L10.2 10.5l3.2 1.8-2.8 5.4" stroke-width="2"/></svg>`,

  // Корона лидера (Топ-1)
  crown: `<svg ${SVG_ATTRS}><path d="M3.5 17.5L5.2 7.5l4.3 4L12 5.5l2.5 6 4.3-4 1.7 10H3.5z" fill="currentColor" fill-opacity="0.28"/><path d="M4.5 20h15"/></svg>`,

  // Сургучная печать (Победа)
  waxSeal: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M18 2.5l2.6 2.2 3.4-.5 1.4 3.1 3.3 1.1-.2 3.4 2.3 2.5-1.7 3 1 3.3-2.9 1.8-.6 3.4-3.4.3-2.1 2.7-3.1-1.3-3.1 1.3-2.1-2.7-3.4-.3-.6-3.4-2.9-1.8 1-3.3-1.7-3 2.3-2.5-.2-3.4 3.3-1.1 1.4-3.1 3.4.5L18 2.5z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5"/><circle cx="18" cy="18" r="9.5" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2 2"/><path d="M14 18.4l2.7 2.7 5.5-6.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

  // Скрепка для фото улики
  paperclip: `<svg ${SVG_ATTRS}><path d="M21.4 11.1l-9.2 9.2a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 0 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4l8.5-8.5"/></svg>`,

  // Кроссворд дня
  crossword: `<svg ${SVG_ATTRS}><rect x="3" y="3" width="18" height="18" rx="1.8" fill="currentColor" fill-opacity="0.14"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><rect x="9" y="9" width="6" height="6" fill="currentColor" fill-opacity="0.55"/></svg>`,
};

const ENGRAVED_SVG_CARDS = {
  notary: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="20" r="9"/><path d="M17 50c1-10 7-15 15-15s14 5 15 15"/><path d="M24 19h16M25 22c2 2 12 2 14 0"/><rect x="42" y="36" width="12" height="15" rx="1.5"/><path d="M45 41h6M45 45h4"/></svg>`,
  cryptographer: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="28" cy="21" r="8"/><path d="M14 50c1-10 7-15 14-15s13 5 14 15"/><circle cx="47" cy="22" r="9"/><path d="M47 16v12M41 22h12"/><circle cx="47" cy="22" r="3"/></svg>`,
  actress: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 18c0-6 28-6 28 0v14c0 9-6 14-14 16-8-2-14-7-14-16V18z"/><path d="M24 26c1.5-2 4.5-2 6 0M34 26c1.5-2 4.5-2 6 0"/><path d="M27 36c3 3 7 3 10 0"/><path d="M32 48v8M26 56h12"/></svg>`,
  smuggler: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 24h32l-4-9H20l-4 9z"/><path d="M12 24h40"/><circle cx="32" cy="31" r="7"/><path d="M16 53c2-9 7-14 16-14s14 5 16 14"/><path d="M24 41l8 7 8-7"/></svg>`,
  clockmaker: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="34" r="17"/><circle cx="32" cy="34" r="12" stroke-dasharray="3 3"/><path d="M32 26v8l6 4"/><path d="M28 13h8M32 13v4"/></svg>`,
  auctioneer: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 18l12-8 10 14-12 8-10-14z"/><path d="M33 27l18 22"/><path d="M12 52h28"/><rect x="15" y="47" width="22" height="5" rx="1"/></svg>`,
  blueprint: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="11" y="14" width="42" height="36" rx="2"/><path d="M18 22h28v20H18z"/><path d="M18 32h14v10M32 22v10h14"/><circle cx="25" cy="27" r="2.5"/></svg>`,
  telegram: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="16" width="44" height="32" rx="2"/><path d="M10 18l22 16 22-16"/><path d="M18 40h6M28 40h2M34 40h8"/></svg>`,
  briefcase: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="21" width="44" height="30" rx="3"/><path d="M24 21v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5"/><path d="M10 33h44"/><rect x="28" y="30" width="8" height="6" rx="1"/></svg>`,
  glove: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 34V16a3 3 0 0 1 6 0v12M28 28V13a3 3 0 0 1 6 0v15M34 28V15a3 3 0 0 1 6 0v14M40 29V20a3 3 0 0 1 6 0v17c0 10-5 16-14 16h-4c-7 0-12-5-14-12l-2-7a3 3 0 0 1 5-2l5 4"/></svg>`,
  lighthouse: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M26 52l3-28h6l3 28H26z"/><rect x="27" y="16" width="10" height="8"/><path d="M25 16l7-6 7 6"/><path d="M12 20l11 0M41 20l11 0M15 13l9 4M49 13l-9 4"/><path d="M14 52h36"/></svg>`,
  express: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="15" y="14" width="34" height="32" rx="4"/><path d="M15 32h34M23 20h18v8H23z"/><circle cx="23" cy="39" r="2.5"/><circle cx="41" cy="39" r="2.5"/><path d="M20 46l-5 8M44 46l5 8M18 51h28"/></svg>`,
  vault: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="12" width="40" height="40" rx="4"/><circle cx="32" cy="32" r="12"/><circle cx="32" cy="32" r="4"/><path d="M32 20v8M32 36v8M20 32h8M36 32h8"/></svg>`,
  opera: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14h40v36H12z"/><path d="M12 14c8 8 12 18 12 36M52 14c-8 8-12 18-12 36"/><path d="M18 14c6 5 22 5 28 0"/><path d="M24 38h16"/></svg>`,
  pier: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 34h44M16 34v16M32 34v16M48 34v16"/><path d="M14 26h14v8M16 26v-6"/><path d="M10 50c4-3 8 3 12 0s8 3 12 0 8 3 12 0 6 2 8 0"/></svg>`,
  salon: `<svg class="ink-illustration ink-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="18" width="40" height="28" rx="6"/><path d="M32 24l5 8-5 8-5-8 5-8z"/><circle cx="20" cy="32" r="2.2"/><circle cx="44" cy="32" r="2.2"/></svg>`,
};

const VALID_CHARACTER_IDS = new Set([
  // 16 оригинальных
  'bartender', 'courier', 'watch', 'ticket', 'archivist', 'key', 'diplomat', 'safe',
  'letter', 'camera', 'witness', 'guard', 'doctor', 'jeweler', 'captain', 'diary',
  // 48 новых гравюр (всего 64 уникальные карточки!)
  'widow', 'inspector', 'diva', 'butler', 'professor', 'gambler', 'reporter', 'banker',
  'aviator', 'magician', 'maestro', 'baron', 'chef', 'helmsman', 'apothecary', 'tailor',
  'revolver', 'poison', 'loupe', 'compass', 'pipe', 'candle', 'ring', 'hourglass',
  'padlock', 'pen', 'knight', 'phone', 'perfume', 'scroll', 'typewriter', 'violin',
  'flask', 'mirror', 'lantern', 'rider', 'handcuffs', 'teacup', 'sextant', 'judge',
  'boxer', 'decanter', 'spyglass', 'cigarbox', 'locket', 'filmreel', 'scales', 'waxstamp',
  // 16 новых студийных гравюр (всего 80 уникальных PNG-карточек!)
  'notary', 'cryptographer', 'actress', 'smuggler', 'clockmaker', 'auctioneer',
  'blueprint', 'telegram', 'briefcase', 'glove', 'lighthouse', 'express',
  'vault', 'opera', 'pier', 'salon',
]);

export function getUiIcon(name) {
  return UI_ICONS[name] || '';
}

/**
 * Возвращает HTML с гравюрной PNG-иллюстрацией тушью для персонажа/предмета
 */
export function getCharacterIcon(id, alt = '') {
  if (VALID_CHARACTER_IDS.has(id)) {
    return `<img class="ink-illustration" src="assets/icons/${id}.png" alt="${alt}" draggable="false" loading="eager">`;
  }
  if (ENGRAVED_SVG_CARDS[id]) {
    return ENGRAVED_SVG_CARDS[id];
  }
  return UI_ICONS.magnifier;
}

/**
 * Фоновый нуарный Canvas: тёплые пылинки в свете настольной лампы и искры при дедукции
 */
export class NoirCanvas {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.width = 0;
    this.height = 0;
    this.motes = [];
    this.bursts = [];
    this.isGoldTheme = false;
    this.particlesEnabled = true;
    this.rafId = null;

    if (this.canvas && this.ctx) {
      this._resize = this.resize.bind(this);
      window.addEventListener('resize', this._resize);
      this.resize();
      this._initAmbient();
      this._loop();
    }
  }

  setParticlesEnabled(enabled) {
    this.particlesEnabled = Boolean(enabled);
    if (!this.particlesEnabled && this.ctx) {
      this.bursts = [];
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  setTheme(theme) {
    this.theme = theme || 'default';
    this.isGoldTheme = this.theme === 'gold';
  }

  setGoldTheme(isGold) {
    this.isGoldTheme = Boolean(isGold);
    if (isGold) this.theme = 'gold';
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _initAmbient() {
    this.motes = Array.from({ length: 24 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.7 + Math.random() * 1.5,
      vx: -0.08 + Math.random() * 0.16,
      vy: 0.08 + Math.random() * 0.2,
      alpha: 0.1 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  celebrationShower() {
    if (!this.ctx || !this.particlesEnabled) return;
    const colors = ['#FCE09B', '#E2B45A', '#C83630', '#FFF4D2'];
    for (let k = 0; k < 3; k++) {
      setTimeout(() => {
        const cx = this.width * (0.25 + k * 0.25);
        const cy = this.height * 0.34;
        this.burst(cx, cy, colors[k % colors.length], 22);
      }, k * 140);
    }
  }

  burst(x, y, color = '#E2B45A', count = 22) {
    if (!this.ctx || !this.particlesEnabled) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.6 + Math.random() * 3.8;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        r: 1.4 + Math.random() * 2.4,
        life: 1,
        decay: 0.022 + Math.random() * 0.02,
        color,
        spark: i % 3 === 0,
      });
    }
  }

  _loop() {
    this.rafId = requestAnimationFrame(() => this._loop());
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.particlesEnabled) return;

    const motePalette = {
      gold: '252, 214, 120',
      emerald: '132, 226, 180',
      crimson: '245, 148, 148',
      midnight: '164, 198, 245',
      default: '235, 195, 118',
    };
    const moteColor = motePalette[this.theme] || motePalette.default;

    for (const m of this.motes) {
      m.phase += 0.014;
      m.x += m.vx + Math.sin(m.phase) * 0.07;
      m.y += m.vy;
      if (m.y > this.height + 6) {
        m.y = -6;
        m.x = Math.random() * this.width;
      }
      if (m.x < -6) m.x = this.width + 6;
      if (m.x > this.width + 6) m.x = -6;

      const twinkle = m.alpha * (0.65 + 0.35 * Math.sin(m.phase * 1.5));
      ctx.fillStyle = `rgba(${moteColor}, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.09;
      p.vx *= 0.96;
      p.life -= p.decay;

      if (p.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.spark) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6 * p.life;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
