// js/social.js
// Честная таблица лидеров (ТОЛЬКО реальные игроки с сервера, без фейковых ботов-заглушек!),
// верификация рефералов, синхронизация профиля, бонус-ссылки за 10 дней и подписка на уведомления.

import { tma } from './tma.js';
import { getRankInfo } from './state.js';

class SocialService {
  constructor() {
    this.backendOnline = false;
  }

  /**
   * Синхронизация профиля игрока с сервером:
   * - обновляет время последнего визита (для напоминаний если долго не заходил);
   * - подтягивает реальное число подтверждённых рефералов и накопившиеся награды;
   * - проверяет наличие активной бонус-ссылки (за 10+ пройденных дней).
   */
  async syncProfile(state) {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/profile/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          name: user.firstName,
          username: user.username,
          frame: state.profile.profileFrame,
          xp: state.profile.xp,
          rating: state.profile.rating,
          streak: state.profile.streak,
          daysSolved: Object.keys(state.profile.solvedCases || {}).length,
          totalSolved: state.profile.totalSolved || 0,
          adsWatchedTotal: state.profile.adsWatchedTotal || 0,
          starsBalance: state.profile.starsBalance || 0,
        }),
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
   * Отправляет результат дела на сервер для таблицы лидеров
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
      daysSolved: Object.keys(state.profile.solvedCases || {}).length,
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
   * Загружает реальную таблицу лидеров с сервера (tab = 'alltime' | 'daily').
   * Никаких вымышленных ботов!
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
        this.backendOnline = true;
        const entries = (Array.isArray(data.entries) ? data.entries : []).map((e) => ({
          ...e,
          rankTitle: e.rankTitle || getRankInfo(e.xp || 0).current.title,
          isSelf: String(e.userId) === String(user.id),
        }));
        return { entries, source: 'server', selfId: user.id };
      }
    } catch {
      this.backendOnline = false;
    }

    // Если сервер временно недоступен — показываем только честный локальный результат самого игрока (если он есть)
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

    if (tab === 'daily') {
      const entries = selfEntry.todayTimeSec !== null ? [selfEntry] : [];
      return { entries, source: 'offline', selfId: user.id };
    }

    const entries = selfEntry.rating > 0 ? [selfEntry] : [];
    return { entries, source: 'offline', selfId: user.id };
  }

  /**
   * Регистрация и серверная верификация реферала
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
      if (resp.ok) {
        this.backendOnline = true;
        return await resp.json();
      }
    } catch {
      this.backendOnline = false;
    }
    return { ok: false, verified: false, reason: 'offline' };
  }

  /**
   * Запрос розыгрыша ограниченной бонус-ссылки после 10+ пройденных дней
   */
  async rollBonusLink(state) {
    const user = tma.getUser();
    const daysSolved = Object.keys(state.profile.solvedCases || {}).length;
    try {
      const resp = await fetch(`${tma.apiBase}/api/bonus/roll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          daysSolved,
        }),
      });
      if (resp.ok) return await resp.json();
    } catch {
      // noop
    }
    return { ok: false, granted: false };
  }

  /**
   * Активация ограниченной бонус-ссылки на мини-игру с увеличенной наградой
   */
  async claimBonusLink(token) {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/bonus/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          token,
        }),
      });
      if (resp.ok) return await resp.json();
    } catch {
      // noop
    }
    return { ok: false, error: 'Сервер недоступен для проверки бонус-ссылки' };
  }

  async checkTgSubscription() {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/task/check-tg`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tma.getInitData(), userId: user.id }),
      });
      if (resp.ok) return await resp.json();
    } catch {
      // noop
    }
    return { ok: false, subscribed: false, error: 'Сервер недоступен' };
  }

  async requestWithdraw(stars, giftName) {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/withdraw/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tma.getInitData(), userId: user.id, stars, giftName }),
      });
      if (resp.ok) return await resp.json();
    } catch {
      // noop
    }
    return { ok: false, error: 'Сервер недоступен' };
  }

  /**
   * Сохраняет текущую сессию дела на сервере для синхронизации между ПК и телефоном
   */
  async saveSession(sessionKey, sessionData, clear = false) {
    const user = tma.getUser();
    try {
      await fetch(`${tma.apiBase}/api/session/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          name: user.firstName,
          sessionKey,
          session: sessionData || {},
          clear,
        }),
      });
    } catch {
      // noop
    }
  }

  /**
   * Подписка/отписка от уведомлений в Telegram-боте
   */
  async setNotifications(enabled, refNotificationsEnabled = null) {
    const user = tma.getUser();
    try {
      const resp = await fetch(`${tma.apiBase}/api/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tma.getInitData(),
          userId: user.id,
          enabled: Boolean(enabled),
          ...(refNotificationsEnabled !== null ? { refNotificationsEnabled: Boolean(refNotificationsEnabled) } : {}),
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
