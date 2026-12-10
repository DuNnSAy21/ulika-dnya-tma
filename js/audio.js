// js/audio.js
// Тёплый ASMR-движок на базе сгенерированных через Mirli фоли-сэмплов (assets/sfx/*.mp3)
// + мягкая шина Web Audio API (тёплый low-pass фильтр + мягкий компрессор + плавное затухание).

const SFX_FILES = {
  select: 'assets/sfx/select.mp3',
  card_flip: 'assets/sfx/card_flip.mp3',
  stamp: 'assets/sfx/stamp.mp3',
  ui_click: 'assets/sfx/ui_click.mp3',
  error: 'assets/sfx/error.mp3',
  dial_tick: 'assets/sfx/dial_tick.mp3',
  insight: 'assets/sfx/insight.mp3',
  safe_unlock: 'assets/sfx/safe_unlock.mp3',
  modal_open: 'assets/sfx/modal_open.mp3',
  victory: 'assets/sfx/victory.mp3',
  radio_static: 'assets/sfx/radio_static.mp3',
  radio_voice: 'assets/sfx/radio_voice.mp3',
  chem_drop: 'assets/sfx/chem_drop.mp3',
  lock_click: 'assets/sfx/lock_click.mp3',
};

class NoirAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.warmFilter = null;
    this.compressor = null;
    this.muted = false;
    this.buffers = new Map();
    this.loadingStarted = false;

    // Разблокируем и предзагружаем ASMR-сэмплы при первом касании экрана
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this._ensureCtx();
        this.preload();
      };
      window.addEventListener('pointerdown', unlock, { once: true, passive: true });
      window.addEventListener('keydown', unlock, { once: true, passive: true });
    }
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // Мягкая тёплая ASMR-шина: срезаем резкий «песок» > 7.8 кГц и страхуем пики компрессором
        this.warmFilter = this.ctx.createBiquadFilter();
        this.warmFilter.type = 'lowpass';
        this.warmFilter.frequency.value = 7800;
        this.warmFilter.Q.value = 0.55;

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 3;
        this.compressor.attack.value = 0.012;
        this.compressor.release.value = 0.22;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.78;

        this.warmFilter.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.loadingStarted) {
      this.preload();
    }
    return this.ctx;
  }

  preload() {
    if (this.loadingStarted || !this.ctx) return;
    this.loadingStarted = true;

    for (const [key, url] of Object.entries(SFX_FILES)) {
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.buffers.set(key, decoded);
        })
        .catch(() => {
          // Фолбэк на мягкий синтез сработает автоматически
        });
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  isMuted() {
    return this.muted;
  }

  /**
   * Проигрывает сэмпл с ультрамягкой атакой и бархатным хвостом (без резких обрывов и кликов)
   */
  _playBuffer(key, { volume = 0.55, rate = 1.0, jitter = 0.025, delay = 0 } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx || !this.warmFilter) return false;
    const buffer = this.buffers.get(key);
    if (!buffer) return false;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const detuneRate = jitter > 0 ? rate * (1 + (Math.random() * 2 - 1) * jitter) : rate;
    src.playbackRate.setValueAtTime(Math.max(0.65, Math.min(1.5, detuneRate)), now);

    const dur = buffer.duration / detuneRate;
    const fadeIn = Math.min(0.014, dur * 0.12);
    const fadeOut = Math.min(0.22, dur * 0.35);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + fadeIn);
    if (dur > fadeIn + fadeOut) {
      gain.gain.setValueAtTime(volume, now + dur - fadeOut);
    }
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(gain);
    gain.connect(this.warmFilter);
    src.start(now);
    src.stop(now + dur + 0.03);
    return true;
  }

  // Мягкий фолбэк (если первый клик случился до завершения декодирования MP3)
  _softTone(freq, { volume = 0.07, dur = 0.24, type = 'sine', endFreq = null, delay = 0 } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx || !this.warmFilter) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur * 0.75);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(gain);
    gain.connect(this.warmFilter);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Мягкий латунный щелчок (выбор карточки)
  playLighter() {
    if (!this._playBuffer('select', { volume: 0.48, rate: 1.02, jitter: 0.04 })) {
      this._softTone(580, { endFreq: 260, volume: 0.07, dur: 0.11, type: 'triangle' });
    }
  }

  // Переворот плотной архивной карточки + бархатный удар штампа (с нежным ростом тона от серии)
  playCardFlip(combo = 1) {
    const step = Math.min(Math.max(0, combo - 1), 6);
    const rate = 0.96 + step * 0.028;
    const played = this._playBuffer('card_flip', { volume: 0.56, rate, jitter: 0.02 });
    this._playBuffer('stamp', { volume: 0.34, rate: 0.98 + step * 0.015, jitter: 0.02, delay: 0.22 });

    if (!played) {
      const scale = [392, 440, 493.88, 587.33, 659.25, 783.99];
      this._softTone(scale[Math.min(step, scale.length - 1)], { volume: 0.06, dur: 0.28 });
    }
  }

  // Мягкий тактильный тумблер / кнопка UI
  playTypewriter() {
    if (!this._playBuffer('ui_click', { volume: 0.44, rate: 1.0, jitter: 0.045 })) {
      this._softTone(460, { endFreq: 240, volume: 0.055, dur: 0.09, type: 'triangle' });
    }
  }

  // Открытие кожаной папки досье (модальные окна)
  playModalOpen() {
    if (!this._playBuffer('modal_open', { volume: 0.48, rate: 1.0, jitter: 0.025 })) {
      this._softTone(260, { endFreq: 190, volume: 0.05, dur: 0.22 });
    }
  }

  // Вспышка Интуиции / Озарение заряжено (бархатный колокольчик/вибрафон)
  playInsightReady() {
    if (!this._playBuffer('insight', { volume: 0.52, rate: 1.0, jitter: 0.015 })) {
      this._softTone(587.33, { volume: 0.07, dur: 0.45 });
      this._softTone(880, { volume: 0.06, dur: 0.55, delay: 0.09 });
    }
  }

  // Переход к финальной фазе «Ордер на арест»
  playArrestPhase() {
    if (!this._playBuffer('safe_unlock', { volume: 0.52, rate: 0.92, jitter: 0.01 })) {
      this._softTone(220, { volume: 0.07, dur: 0.6 });
      this._softTone(293.66, { volume: 0.06, dur: 0.65, delay: 0.1 });
    }
  }

  // Бархатный удар сургучной печати «АРЕСТОВАН»
  playArrestStamp() {
    if (!this._playBuffer('stamp', { volume: 0.62, rate: 0.9, jitter: 0.015 })) {
      this._softTone(140, { endFreq: 62, volume: 0.14, dur: 0.22 });
    }
  }

  // Мягкий приглушённый стук по дереву при промахе (не бьёт по ушам)
  playError() {
    if (!this._playBuffer('error', { volume: 0.46, rate: 0.96, jitter: 0.03 })) {
      this._softTone(150, { endFreq: 86, volume: 0.1, dur: 0.22 });
    }
  }

  // Щелчок смазанного латунного барабана сейфа
  playDialTick() {
    if (!this._playBuffer('dial_tick', { volume: 0.46, rate: 1.02, jitter: 0.04 })) {
      this._softTone(520, { endFreq: 280, volume: 0.06, dur: 0.08, type: 'triangle' });
    }
  }

  // Открытие сейфа Синдиката
  playSafeUnlock() {
    const p1 = this._playBuffer('safe_unlock', { volume: 0.54, rate: 1.04, jitter: 0.01 });
    this._playBuffer('insight', { volume: 0.42, rate: 1.06, jitter: 0.01, delay: 0.18 });
    if (!p1) {
      [330, 440, 554.37, 659.25].forEach((f, i) => {
        this._softTone(f, { volume: 0.06, dur: 0.5, delay: i * 0.08 });
      });
    }
  }

  // Тёплый, приятный и НЕ громкий нуарный аккорд победы (Mirli Rhodes + вибрафон)
  playVictory() {
    if (!this._playBuffer('victory', { volume: 0.34, rate: 1.0, jitter: 0.005 })) {
      [293.66, 349.23, 440, 523.25].forEach((f, i) => {
        this._softTone(f, { volume: 0.045, dur: 0.75, delay: i * 0.09 });
      });
    }
  }

  // Капля реагента в пробирку (Mirli foley)
  playChemDrop(step = 1) {
    if (!this._playBuffer('chem_drop', { volume: 0.45, rate: 0.94 + step * 0.06, jitter: 0.03 })) {
      this._softTone(420 + step * 70, { endFreq: 680, volume: 0.05, dur: 0.14 });
    }
  }

  // Щелчок латунного штифта цилиндрового замка (Mirli foley)
  playLockPin(step = 1) {
    if (!this._playBuffer('lock_click', { volume: 0.5, rate: 0.95 + step * 0.05, jitter: 0.02 })) {
      this._softTone(640, { endFreq: 320, volume: 0.06, dur: 0.09, type: 'triangle' });
    }
  }

  // Телеграфный писк Морзе
  playMorseBeep(pitch = 1.0) {
    this._softTone(680 * pitch, { volume: 0.045, dur: 0.11, type: 'sine' });
  }

  /**
   * Запускает мягкий миксер для мини-игры «Радиоперехват»:
   * - тихий тёплый шум эфира (radio_static) затихает по мере приближения к волне;
   * - винтажный голос старого радио на вымышленном языке (radio_voice) плавно проявляется!
   */
  startRadioTuner() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.warmFilter) {
      return { setClarity() {}, stop() {} };
    }
    const staticBuf = this.buffers.get('radio_static');
    const voiceBuf = this.buffers.get('radio_voice');
    const nodes = [];

    const staticGain = ctx.createGain();
    staticGain.gain.value = 0.0001;
    staticGain.connect(this.warmFilter);

    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 0.0001;
    // Лёгкий bandpass для ретро-радио динамика
    const voiceFilter = ctx.createBiquadFilter();
    voiceFilter.type = 'bandpass';
    voiceFilter.frequency.value = 1450;
    voiceFilter.Q.value = 0.8;
    voiceFilter.connect(voiceGain);
    voiceGain.connect(this.warmFilter);

    if (staticBuf) {
      const sSrc = ctx.createBufferSource();
      sSrc.buffer = staticBuf;
      sSrc.loop = true;
      sSrc.connect(staticGain);
      sSrc.start();
      nodes.push(sSrc);
    }

    if (voiceBuf) {
      const vSrc = ctx.createBufferSource();
      vSrc.buffer = voiceBuf;
      vSrc.loop = true;
      vSrc.connect(voiceFilter);
      vSrc.start();
      nodes.push(vSrc);
    }

    let stopped = false;
    return {
      setClarity: (clarity) => {
        if (stopped || !this.ctx) return;
        const c = Math.max(0, Math.min(1, clarity));
        const t = this.ctx.currentTime;
        // Тихий нераздражающий шум: макс 0.16 вдали, падает до 0.015 на чистой волне
        staticGain.gain.setTargetAtTime(0.16 * (1 - c * 0.9), t, 0.08);
        // Старый радио-эфир: появляется плавно при приближении к частоте
        voiceGain.gain.setTargetAtTime(c > 0.2 ? 0.28 * Math.pow(c, 1.3) : 0.001, t, 0.08);
      },
      stop: () => {
        if (stopped) return;
        stopped = true;
        try {
          const t = this.ctx.currentTime;
          staticGain.gain.setTargetAtTime(0.0001, t, 0.04);
          voiceGain.gain.setTargetAtTime(0.0001, t, 0.04);
          setTimeout(() => {
            nodes.forEach((n) => { try { n.stop(); } catch {} });
          }, 160);
        } catch {
          // noop
        }
      },
    };
  }

  // Бархатный шорох бумаги / сигареты (ASMR)
  playPaperSlide(pitch = 1.0) {
    if (!this._playBuffer('card_flip', { volume: 0.34, rate: 1.18 * pitch, jitter: 0.06 })) {
      this._softTone(340 * pitch, { endFreq: 210 * pitch, volume: 0.045, dur: 0.12, type: 'triangle' });
    }
  }

  // Мягкий металлический щелчок фиксации слота / штифта (ASMR)
  playSlotSnap(step = 0) {
    const rate = 0.98 + Math.min(step, 5) * 0.055;
    if (!this._playBuffer('dial_tick', { volume: 0.42, rate, jitter: 0.025 })) {
      this._softTone(480 + step * 55, { endFreq: 320 + step * 40, volume: 0.055, dur: 0.09, type: 'triangle' });
    }
  }

  // Тёплое озарение при проявке плёнки / расшифровке УФ
  playEvidence() {
    if (!this._playBuffer('insight', { volume: 0.54, rate: 1.04, jitter: 0.015 })) {
      this._softTone(523.25, { volume: 0.065, dur: 0.38 });
      this._softTone(659.25, { volume: 0.06, dur: 0.46, delay: 0.08 });
      this._softTone(783.99, { volume: 0.055, dur: 0.55, delay: 0.16 });
    }
  }

  // Треск и тление сгорающей карточки при провале экспертизы
  playCardBurn() {
    this._playBuffer('error', { volume: 0.5, rate: 0.82, jitter: 0.02 });
    const ctx = this._ensureCtx();
    if (!ctx || !this.warmFilter) return;
    const now = ctx.currentTime;
    const dur = 0.42;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, 1.8);
      data[i] = (Math.random() * 2 - 1) * env * (Math.random() > 0.82 ? 1 : 0.28);
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.warmFilter);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // Хруст / раскол латунного жетона при потере попытки
  playBadgeCrack() {
    this._playBuffer('error', { volume: 0.44, rate: 0.9, jitter: 0.02 });
    this._softTone(290, { endFreq: 110, volume: 0.085, dur: 0.24, type: 'triangle', delay: 0.04 });
    this._softTone(185, { endFreq: 72, volume: 0.075, dur: 0.3, type: 'sine', delay: 0.08 });
  }
}

export const audio = new NoirAudio();
