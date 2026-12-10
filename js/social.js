// js/social.js
// Сбалансированная таблица лидеров (Общий рейтинг + Дело дня), рефералы, дуэли и подписка на уведомления.
// Автоматически синхронизируется с бэкендом (/api/*), а в автономном режиме использует локальный движок соперников.

import { tma } from './tma.js';
import { getRankInfo, computeCaseRating } from './state.js';

// Базовый ростер соперников для оффлайн/демо-режима (демонстрирует баланс: ветераны с 1-го дня vs быстрые сыщики)
function buildFallbackRoster(todayCase) {
  const days = Math.max(1, todayCase);
  const rivals = [
    {
      userId: 'bot_1',
      name: 'Комиссар Волков',
      frame: 'gold_syndicate',
      streak: days,
      daysPlayed: days,
      avgTimeSec: 118,
      todayTimeSec: 109,
      mistakes: 0,
      difficulty: 'standard',
      xp: 1450 + days * 120,
      tag: 'С 1-го дня',
    },
    {
      userId: 'bot_2',
      name: 'Анна Соколова',
      frame: 'emerald_seal',
      streak: Math.max(1, days - 1),
      daysPlayed: Math.max(1, days - 1),
      avgTimeSec: 54,
      todayTimeSec: 49,
      mistakes: 0,
      difficulty: 'hard',
      xp: 980 + days * 140,
      tag: 'Спидраннер',
    },
    {
      userId: 'bot_3',
      name: 'Агент Морган',
      frame: 'crimson_wax',
      streak: days,
      daysPlayed: days,
      avgTimeSec: 145,
      todayTimeSec: 138,
      mistakes: 1,
      difficulty: 'standard',
      xp: 1120 + days * 105,
      tag: 'С 1-го дня',
    },
    {
      userId: 'bot_4',
      name: 'Максим К.',
      frame: 'silver_cipher',
      streak: Math.max(1, Math.min(days, 3)),
      daysPlayed: Math.max(1, Math.min(days, 3)),
      avgTimeSec: 46,
      todayTimeSec: 44,
      mistakes: 0,
      difficulty: 'standard',
      xp: 620 + days * 95,
      tag: 'Быстрый ум',
    },
    {
      userId: 'bot_5',
      name: 'Елена В.',
      frame: 'brass',
      streak: Math.max(1, Math.min(days, 4)),
      daysPlayed: Math.max(1, Math.min(days, 4)),
      avgTimeSec: 88,
      todayTimeSec: 82,
      mistakes: 0,
      difficulty: 'standard',
      xp: 480 + days * 80,
      tag: 'Точный след',
    },
    {
      userId: 'bot_6',
      name: 'Детектив Рэй',
      frame: 'agency_chief',
      streak: Math.max(1, days - 2),
      daysPlayed: Math.max(1, days - 2),
      avgTimeSec: 76,
      todayTimeSec: 71,
      mistakes: 0,
      difficulty: 'standard',
      xp: 790 + days * 90,
      tag: 'Ветеран',
    },
  ];

  return rivals.map((r) => {
    const perCase = computeCaseRating({
      timeSec: r.avgTimeSec,
      mistakes: r.mistakes,
      adHintsUsed: 0,
      streak: r.streak,
      difficulty: r.difficulty,
    });
    const todayRating = computeCaseRating({
      timeSec: r.todayTimeSec,
      mistakes: r.mistakes,
      adHintsUsed: 0,
      streak: r.streak,
      difficulty: r.difficulty,
    });
    return {
      userId: r.userId,
      name: r.name,
      frame: r.frame,
      rankTitle: getRankInfo(r.xp).current.title,
      streak: r.streak,
      rating: perCase * r.daysPlayed,
      todayRating,
      todayTimeSec: r.todayTimeSec,
      todayMistakes: r.mistakes,
      tag: r.tag,
    };
  });
}

class SocialService {
  constructor() {
    this.backendOnline = false;
  }

  /**
   * Отправляет результат дела на сервер (если бэкенд поднят)
   */
  async submitScore(state) {
    const user = tma.getUser();
    const solvedToday = state.profile.solvedCases[state.todayCase];
    const payload = {
      initData: tma.getInitData(),
      userId: user.id,
      name: user.firstName,
      username: user.username,
      caseNumber: state.caseNumber,
      mode: state.mode,
      difficulty: state.difficulty,
      timeSec: state.elapsedSec,
      mistakes: state.mistakes,
      adHintsUsed: state.adHintsUsed,
      streak: state.profile.streak,
      rating: state.profile.rating,
      xp: state.profile.xp,
      frame: state.profile.profileFrame,
      todayTimeSec: solvedToday ? solvedToday.timeSec : null,
      todayRating: solvedToday ? solvedToday.rating : 0,
    };

    try {
      const resp = await fetch(`${tma.apiBase}/api/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (resp.ok) {
        this.backendOnline = true;
        return await resp.json();
      }
    } catch {
      this.backendOnline = false;
    }
    return null;
  }

  /**
   * Загружает таблицу лидеров: tab = 'alltime' | 'daily'
   */
  async fetchLeaderboard(state, tab = 'alltime') {
    const user = tma.getUser();
    try {
      const resp = await fetch(
        `${tma.apiBase}/api/leaderboard?tab=${encodeURIComponent(tab)}&caseNumber=${state.todayCase}`,
        { cache: 'no-store' }
      );
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.entries) && data.entries.length > 0) {
          this.backendOnline = true;
          return { entries: data.entries, source: 'server', selfId: user.id };
        }
      }
    } catch {
      this.backendOnline = false;
    }

    // Локальный fallback с реальным местом игрока
    const roster = buildFallbackRoster(state.todayCase);
    const todaySolved = state.profile.solvedCases[state.todayCase];
    const selfEntry = {
      userId: user.id,
      name: user.firstName,
      frame: state.profile.profileFrame || 'brass',
      rankTitle: getRankInfo(state.profile.xp).current.title,
      streak: state.profile.streak,
      rating: state.profile.rating || 0,
      todayRating: todaySolved ? todaySolved.rating : 0,
      todayTimeSec: todaySolved ? todaySolved.timeSec : null,
      todayMistakes: todaySolved ? todaySolved.mistakes : null,
      isSelf: true,
    };

    const combined = [...roster, selfEntry];
    if (tab === 'daily') {
      const filtered = combined.filter((e) => e.todayTimeSec !== null && e.todayTimeSec !== undefined);
      filtered.sort((a, b) => {
        if (b.todayRating !== a.todayRating) return b.todayRating - a.todayRating;
        return a.todayTimeSec - b.todayTimeSec;
      });
      return { entries: filtered, source: 'local', selfId: user.id };
    }

    combined.sort((a, b) => b.rating - a.rating);
    return { entries: combined, source: 'local', selfId: user.id };
  }

  /**
   * Регистрация реферала на сервере (и локальная выдача стартового бонуса новичку)
   */
  async registerReferral(referrerId) {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/referral`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          name: user.firstName,
          referrerId,
        }),
      });
      if (resp.ok) return await resp.json();
    } catch {
      // noop
    }
    return { ok: true, local: true };
  }

  /**
   * Подписка/отписка от ежедневного пуш-уведомления о новом деле в боте
   */
  async setNotifications(enabled) {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          enabled: Boolean(enabled),
        }),
      });
      if (resp.ok) return await resp.json();
    } catch {
      // noop
    }
    return { ok: true, local: true };
  }
}

export const social = new SocialService();
