// js/monetization.js
// Монетизация: Adsgram Rewarded Video + реальные инвойсы Telegram Stars (через серверный /api/create-invoice)
// с безопасным Mock-режимом для локального тестирования.

import { tma } from './tma.js';

const DEFAULT_ADSGRAM_BLOCK_ID =
  (typeof window !== 'undefined' && window.APP_CONFIG?.adsgramBlockId) || '';

class MonetizationManager {
  constructor() {
    this.adsgramBlockId = DEFAULT_ADSGRAM_BLOCK_ID;
    this.adController = null;
    this.backendAvailable = false;
    this.starsReady = false;
    this.initAdsgram(this.adsgramBlockId);
  }

  /**
   * Загружает публичную конфигурацию с сервера (ADSGRAM_BLOCK_ID, botUsername, starsReady)
   */
  async syncServerConfig() {
    try {
      const resp = await fetch(`${tma.apiBase}/api/config`, { cache: 'no-store' });
      if (!resp.ok) return;
      const cfg = await resp.json();
      this.backendAvailable = true;
      this.starsReady = Boolean(cfg.starsReady);
      if (cfg.botUsername) tma.setBotUsername(cfg.botUsername);
      if (cfg.adsgramBlockId && cfg.adsgramBlockId !== this.adsgramBlockId) {
        this.adsgramBlockId = cfg.adsgramBlockId;
        this.initAdsgram(this.adsgramBlockId);
      }
    } catch {
      this.backendAvailable = false;
    }
  }

  initAdsgram(blockId) {
    if (!blockId || blockId === 'int-0000') {
      this.adController = null;
      return;
    }
    if (typeof window !== 'undefined' && window.Adsgram?.init) {
      try {
        this.adController = window.Adsgram.init({ blockId: String(blockId) });
      } catch {
        this.adController = null;
      }
    }
  }

  getStatus() {
    return {
      adsgramConfigured: Boolean(this.adController),
      starsConfigured: Boolean(!tma.isMock && this.backendAvailable && this.starsReady),
      isMockEnv: tma.isMock,
    };
  }

  /**
   * Показ рекламы за награду (Adsgram в TMA или 2-секундный оверлей в локальном/тест-режиме)
   */
  async showRewardedAd(reasonLabel = 'Подсказка лаборатории') {
    if (!tma.isMock && this.adController?.show) {
      try {
        const res = await this.adController.show();
        return { rewarded: Boolean(res?.done ?? true), mode: 'adsgram' };
      } catch {
        return { rewarded: false, mode: 'adsgram' };
      }
    }

    return this._showSimulatedAdOverlay(reasonLabel);
  }

  _showSimulatedAdOverlay(reasonLabel) {
    return new Promise((resolve) => {
      const dialog = document.getElementById('ad-modal');
      const titleEl = document.getElementById('ad-modal-reason');
      const timerEl = document.getElementById('ad-countdown');
      const barEl = document.getElementById('ad-progress-fill');

      if (!dialog) {
        setTimeout(() => resolve({ rewarded: true, mode: 'mock' }), 2000);
        return;
      }

      if (titleEl) titleEl.textContent = reasonLabel;
      if (timerEl) timerEl.textContent = '2';
      if (barEl) {
        barEl.style.transition = 'none';
        barEl.style.width = '0%';
      }

      if (!dialog.open) {
        dialog.showModal();
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (barEl) {
            barEl.style.transition = 'width 2s linear';
            barEl.style.width = '100%';
          }
        });
      });

      let remaining = 2;
      const interval = setInterval(() => {
        remaining -= 1;
        if (timerEl && remaining > 0) {
          timerEl.textContent = String(remaining);
        }
        if (remaining <= 0) {
          clearInterval(interval);
          if (dialog.open) dialog.close();
          resolve({ rewarded: true, mode: 'mock' });
        }
      }, 1000);
    });
  }

  /**
   * Оплата Telegram Stars:
   * 1) Если работаем в реальном Telegram + есть бэкенд с BOT_TOKEN -> запрашиваем createInvoiceLink (XTR)
   *    и открываем нативное окно оплаты tg.openInvoice(invoiceUrl).
   * 2) В локальном/dev режиме -> открываем диалог тестовой оплаты Stars.
   */
  async purchaseStars({ itemId, title, description, stars, invoiceUrl = null }) {
    let resolvedUrl = invoiceUrl;

    if (!tma.isMock && !resolvedUrl && this.backendAvailable && this.starsReady && itemId) {
      try {
        const resp = await fetch(`${tma.apiBase}/api/create-invoice`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemId,
            initData: tma.getInitData(),
            userId: tma.getUser().id,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.invoiceUrl) resolvedUrl = data.invoiceUrl;
        }
      } catch {
        // fallback below if network fails
      }
    }

    if (!tma.isMock && tma.tg?.openInvoice && resolvedUrl) {
      return new Promise((resolve) => {
        try {
          tma.tg.openInvoice(resolvedUrl, (status) => {
            resolve({ paid: status === 'paid', status, mode: 'telegram' });
          });
        } catch {
          resolve({ paid: false, status: 'failed', mode: 'telegram' });
        }
      });
    }

    return this._showMockStarsDialog({ title, description, stars });
  }

  _showMockStarsDialog({ title, description, stars }) {
    return new Promise((resolve) => {
      const dialog = document.getElementById('stars-modal');
      const titleEl = document.getElementById('stars-modal-title');
      const descEl = document.getElementById('stars-modal-desc');
      const priceEl = document.getElementById('stars-modal-price');

      if (!dialog) {
        resolve({ paid: true, status: 'paid', mode: 'mock' });
        return;
      }

      if (titleEl) titleEl.textContent = title;
      if (descEl) descEl.textContent = description;
      if (priceEl) priceEl.textContent = `${stars} Stars`;

      const onClose = () => {
        const result = dialog.returnValue;
        dialog.returnValue = '';
        dialog.removeEventListener('close', onClose);
        resolve({ paid: result === 'confirm', status: result || 'cancelled', mode: 'mock' });
      };

      dialog.addEventListener('close', onClose);
      if (!dialog.open) {
        dialog.showModal();
      }
    });
  }
}

export const monetization = new MonetizationManager();
