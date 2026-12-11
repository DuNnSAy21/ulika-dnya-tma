// js/tma.js
// Интеграция с Telegram Mini Apps SDK, разбор start_param (рефералы и дуэли),
// профиль пользователя и безопасный Mock-режим вне Telegram.

const STORAGE_PREFIX = 'ulika_dnya_v2_';

class TelegramBridge {
  constructor() {
    this.tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
    this.isMock = !this.tg || !this.tg.initData;
    this.initialized = false;
    this.hapticsEnabled = true;
    this.botUsername = (typeof window !== 'undefined' && window.APP_CONFIG?.botUsername) || 'ulikadnya_bot';
    this.apiBase = (typeof window !== 'undefined' && window.APP_CONFIG?.apiBase) || '';
  }

  setHapticsEnabled(enabled) {
    this.hapticsEnabled = Boolean(enabled);
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    if (this.tg) {
      try {
        this.tg.ready?.();
        this.tg.expand?.();
        this.tg.disableVerticalSwipes?.();
        this.tg.setHeaderColor?.('#160F0B');
        this.tg.setBackgroundColor?.('#160F0B');
      } catch {
        // Игнорируем неподдерживаемые методы старых версий WebApp
      }
    }
  }

  setBotUsername(name) {
    if (name && typeof name === 'string') {
      this.botUsername = name.replace(/^@/, '');
    }
  }

  setThemeChrome(bgColor = '#160F0B') {
    const bg = typeof bgColor === 'boolean' ? (bgColor ? '#140E07' : '#160F0B') : bgColor;
    if (this.tg) {
      try {
        this.tg.setHeaderColor?.(bg);
        this.tg.setBackgroundColor?.(bg);
      } catch {
        // noop
      }
    }
  }

  /**
   * Возвращает данные пользователя Telegram или стабильного локального детектива
   */
  getUser() {
    const tgUser = this.tg?.initDataUnsafe?.user;
    if (tgUser && tgUser.id) {
      return {
        id: String(tgUser.id),
        firstName: tgUser.first_name || tgUser.username || 'Детектив',
        username: tgUser.username || '',
        isTelegram: true,
      };
    }

    let localId = null;
    try {
      localId = localStorage.getItem(STORAGE_PREFIX + 'local_uid');
      // Браузерный тестовый профиль всегда с префиксом local_, чтобы не пересекаться с настоящими Telegram-ID
      if (!localId || /^\d+$/.test(localId)) {
        localId = 'local_' + String(100000 + Math.floor(Math.random() * 899999));
        localStorage.setItem(STORAGE_PREFIX + 'local_uid', localId);
      }
    } catch {
      localId = 'local_777001';
    }

    return {
      id: localId,
      firstName: 'Вы (Детектив)',
      username: 'local_detective',
      isTelegram: false,
    };
  }

  getInitData() {
    return this.tg?.initData || '';
  }

  /**
   * Разбирает start_param из Telegram Mini App или ?startapp= из URL браузера
   */
  getStartParam() {
    const tgParam = this.tg?.initDataUnsafe?.start_param;
    if (tgParam) return String(tgParam);
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('startapp') || urlParams.get('tgWebAppStartParam') || '';
    }
    return '';
  }

  parseStartParam() {
    const raw = this.getStartParam();
    if (!raw) return null;

    if (raw.startsWith('bonus_')) {
      // bonus_<token>_<gameType>
      const parts = raw.split('_');
      if (parts.length >= 3) {
        const token = parts[1];
        const gameType = parts.slice(2).join('_');
        if (token && gameType) {
          return { type: 'bonus_minigame', token, gameType };
        }
      }
    }

    if (raw.startsWith('ref_')) {
      const referrerId = raw.slice(4).trim();
      if (referrerId && referrerId !== this.getUser().id) {
        return { type: 'referral', referrerId };
      }
    }

    if (raw.startsWith('chal_')) {
      const parts = raw.split('_');
      // chal_<caseNumber>_<timeSec>_<uid>_<encodedName...>
      if (parts.length >= 4) {
        const caseNumber = parseInt(parts[1], 10);
        const targetTimeSec = parseInt(parts[2], 10);
        const challengerId = parts[3];
        const rawName = parts.slice(4).join('_');
        let challengerName = 'Напарник';
        try {
          if (rawName) challengerName = decodeURIComponent(rawName);
        } catch {
          challengerName = rawName || 'Напарник';
        }
        if (Number.isFinite(caseNumber) && Number.isFinite(targetTimeSec) && targetTimeSec > 0) {
          return {
            type: 'challenge',
            caseNumber,
            targetTimeSec,
            challengerId,
            challengerName,
          };
        }
      }
    }

    return null;
  }

  buildStartAppUrl(startParam) {
    return `https://t.me/${this.botUsername}?startapp=${encodeURIComponent(startParam)}`;
  }

  haptic(type = 'select') {
    if (!this.hapticsEnabled) return;
    const hf = this.tg?.HapticFeedback;
    if (!hf) return;

    try {
      switch (type) {
        case 'select':
          hf.selectionChanged?.();
          break;
        case 'success':
          hf.notificationOccurred?.('success');
          break;
        case 'error':
          hf.notificationOccurred?.('error');
          break;
        case 'warning':
          hf.notificationOccurred?.('warning');
          break;
        case 'impact':
          hf.impactOccurred?.('medium');
          break;
        default:
          hf.selectionChanged?.();
      }
    } catch {
      // noop
    }
  }

  async saveData(key, value) {
    const fullKey = STORAGE_PREFIX + key;
    const serialized = JSON.stringify(value);

    try {
      localStorage.setItem(fullKey, serialized);
    } catch {
      // noop
    }

    if (!this.isMock && this.tg?.CloudStorage?.setItem) {
      return new Promise((resolve) => {
        try {
          this.tg.CloudStorage.setItem(fullKey, serialized, () => resolve(true));
        } catch {
          resolve(false);
        }
      });
    }
    return true;
  }

  async loadData(key, fallback = null) {
    const fullKey = STORAGE_PREFIX + key;

    if (!this.isMock && this.tg?.CloudStorage?.getItem) {
      const cloudVal = await new Promise((resolve) => {
        try {
          this.tg.CloudStorage.getItem(fullKey, (err, val) => {
            if (!err && val) {
              try {
                resolve(JSON.parse(val));
                return;
              } catch {
                // fallback
              }
            }
            resolve(null);
          });
        } catch {
          resolve(null);
        }
      });
      if (cloudVal !== null) return cloudVal;
    }

    try {
      const raw = localStorage.getItem(fullKey);
      if (raw !== null) return JSON.parse(raw);
    } catch {
      // noop
    }
    return fallback;
  }

  async shareResult(shareText, shareTargetUrl = null) {
    const botUrl = shareTargetUrl || `https://t.me/${this.botUsername}`;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(botUrl)}&text=${encodeURIComponent(shareText)}`;

    if (!this.isMock && this.tg?.openTelegramLink) {
      try {
        this.tg.openTelegramLink(shareUrl);
        return { method: 'telegram', ok: true };
      } catch {
        // fallback below
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(`${shareText}\n${botUrl}`);
        return { method: 'clipboard', ok: true };
      } catch {
        // fallback
      }
    }

    return { method: 'fallback', ok: false, text: shareText };
  }
}

export const tma = new TelegramBridge();
