(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const integrityBar = document.getElementById('integrity-bar');
  const integrityVal = document.getElementById('integrity-val');
  const tempVal = document.getElementById('temp-val');
  const sectorVal = document.getElementById('sector-val');
  const timerVal = document.getElementById('timer-val');
  const bridgeVal = document.getElementById('bridge-val');
  const hazardVal = document.getElementById('hazard-val');
  const scoreVal = document.getElementById('score-val');
  const comboVal = document.getElementById('combo-val');
  const voltageReadout = document.getElementById('voltage-readout');
  const targetReadout = document.getElementById('target-readout');
  const motorAVal = document.getElementById('motor-a-val');
  const motorBVal = document.getElementById('motor-b-val');
  const motorABar = document.getElementById('motor-a-bar');
  const motorBBar = document.getElementById('motor-b-bar');
  const muteBtn = document.getElementById('mute-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const restartQuickBtn = document.getElementById('restart-quick-btn');
  const overlayPause = document.getElementById('overlay-pause');
  const resumeBtn = document.getElementById('resume-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const pauseMenuBtn = document.getElementById('pause-menu-btn');
  const polarityBtn = document.getElementById('polarity-btn');
  const pulseBtn = document.getElementById('pulse-btn');

  // Overlays
  const overlayStart = document.getElementById('overlay-start');
  const overlayGameOver = document.getElementById('overlay-gameover');
  const overlayVictory = document.getElementById('overlay-victory');
  const victoryScoreEl = document.getElementById('victory-score');
  const victoryIntegrityEl = document.getElementById('victory-integrity');
  const nextSectorBtn = document.getElementById('next-sector-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const levelsBtn = document.getElementById('levels-btn');
  const levelsPlayBtn = document.getElementById('levels-play-btn');
  const instructionsBtn = document.getElementById('instructions-btn');
  const menuSoundBtn = document.getElementById('menu-sound-btn');
  const exitBtn = document.getElementById('exit-btn');
  const menuMain = document.getElementById('menu-main');
  const menuLevels = document.getElementById('menu-levels');
  const menuInstructions = document.getElementById('menu-instructions');
  const levelBtns = document.querySelectorAll('.level-btn');
  const backBtns = document.querySelectorAll('.back-btn');
  const bestScoreStart = document.getElementById('best-score-start');
  const finalScoreEl = document.getElementById('final-score');
  const finalBestEl = document.getElementById('final-best');
  const finalSectorEl = document.getElementById('final-sector');

  const STORAGE_KEY = 'g1126_glacier_potentiometer_best';
  const MIN_V = 0;
  const MAX_V = 12;

  // Procedural Web Audio Engine
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastTickV = 6;
      this.musicGain = null;
      this.musicStarted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (this.ctx && !this.musicStarted) {
        this.startMusic();
      }
    }

    startMusic() {
      if (!this.ctx || this.musicStarted) return;
      this.musicStarted = true;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime);
      this.musicGain.connect(this.ctx.destination);

      [110, 164.81, 220].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        osc.connect(this.musicGain);
        osc.start();
      });
    }

    toggleMute() {
      this.muted = !this.muted;
      muteBtn.textContent = this.muted ? '🔇' : '🔊';
      if (menuSoundBtn) {
        menuSoundBtn.textContent = this.muted ? 'SOUND: OFF' : 'SOUND: ON';
      }
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setValueAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime);
      }
    }

    playClick() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.04);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    playMotorActivate() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playVictory() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.11, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.28);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.3);
      });
    }

    playDialTick(voltage) {
      if (this.muted || !this.ctx) return;
      if (Math.abs(voltage - this.lastTickV) < 0.25) return;
      this.lastTickV = voltage;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + voltage * 45, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    playPulse() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playLock(combo = 1) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const base = 420 + Math.min(combo, 10) * 35;
      [base, base * 1.25].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        gain.gain.setValueAtTime(0.11, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.17);
      });
    }

    playHit() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.24);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    }
  }

  const audio = new AudioEngine();

  // Game State
  const state = {
    running: false,
    paused: false,
    width: 0,
    height: 0,
    dpr: 1,
    voltage: 6.0,
    targetDialV: 6.0,
    polarity: '+',
    targetVoltage: 6.0,
    integrity: 100,
    temp: -42.0,
    score: 0,
    bestScore: Number(localStorage.getItem(STORAGE_KEY) || 0),
    combo: 1,
    sector: 1,
    selectedSector: 1,
    sectorProgress: 0,
    tutorialObjIndex: 0,
    feedbackText: '',
    feedbackColor: '#7effd4',
    feedbackTimer: 0,
    spawnTimer: 0,
    pulseCooldown: 0,
    shake: 0,
    time: 0,
    elapsedTime: 0,
    signals: [],
    particles: [],
    pulses: [],
    cornices: [],
    corniceTimer: 4.5,
    snow: [],
    clouds: [],
    keys: {},
    dragging: false,
    wiperHovered: false,
    wiperSelected: false,
    activeBridgeIndex: -1,
    hoveredBridgeIndex: -1,
    crevasseBridges: [
      { pos: 0.35, locked: false, reqPolarity: '+' },
      { pos: 0.55, locked: false, reqPolarity: '-' },
      { pos: 0.72, locked: false, reqPolarity: '+' }
    ],
    motorA: { voltage: 6.0, angle: 0, rpm: 0, active: true },
    motorB: { voltage: 6.0, angle: 0, rpm: 0, active: true },
    lastDragX: 0,
    lastDragY: 0
  };

  bestScoreStart.textContent = state.bestScore;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = rect.width;
    state.height = rect.height;
    canvas.width = Math.floor(rect.width * state.dpr);
    canvas.height = Math.floor(rect.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    initSnow();
    initClouds();
  }

  function initClouds() {
    state.clouds = [];
    const count = 6;
    for (let i = 0; i < count; i++) {
      state.clouds.push({
        x: Math.random() * state.width,
        y: state.height * (0.08 + Math.random() * 0.24),
        w: 140 + Math.random() * 180,
        h: 26 + Math.random() * 24,
        speed: 6 + Math.random() * 10,
        alpha: 0.06 + Math.random() * 0.08
      });
    }
  }

  function initSnow() {
    state.snow = [];
    const count = Math.floor((state.width * state.height) / 14000);
    for (let i = 0; i < count; i++) {
      state.snow.push({
        x: Math.random() * state.width,
        y: Math.random() * state.height,
        r: 0.8 + Math.random() * 1.8,
        vx: -12 - Math.random() * 18,
        vy: 14 + Math.random() * 24,
        alpha: 0.15 + Math.random() * 0.45
      });
    }
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function setVoltage(v) {
    state.targetDialV = clamp(v, MIN_V, MAX_V);
  }

  function getDialCenter() {
    const isNarrow = state.width < 680;
    return {
      x: isNarrow ? state.width * 0.5 : state.width * 0.23,
      y: isNarrow ? state.height * 0.68 : state.height * 0.54,
      r: Math.min(state.width, state.height) * (isNarrow ? 0.18 : 0.19)
    };
  }

  function getCoreCenter() {
    const isNarrow = state.width < 680;
    return {
      x: isNarrow ? state.width * 0.5 : state.width * 0.68,
      y: isNarrow ? state.height * 0.27 : state.height * 0.48,
      r: Math.min(state.width, state.height) * 0.085
    };
  }

  function spawnSignal() {
    const roll = Math.random();
    let type = 'harmonic';
    if (state.sector >= 2 && roll > 0.58 && roll <= 0.86) type = 'thermal';
    else if (state.sector >= 3 && roll > 0.86) type = 'glitch';

    const core = getCoreCenter();
    const angle = (Math.random() - 0.5) * 1.1; // approach from right/upper-right
    const dist = Math.max(state.width, state.height) * 0.55;
    const baseV =
      state.sector === 1
        ? [3.0, 9.0, 6.0][state.sectorProgress % 3]
        : Number((1.0 + Math.random() * 10.0).toFixed(2));
    const speed = state.sector === 1 ? 52 : 78 + state.sector * 13 + Math.random() * 20;

    state.signals.push({
      type,
      polarity: Math.random() < 0.5 ? '+' : '-',
      x: core.x + Math.cos(angle) * dist,
      y: core.y + Math.sin(angle) * dist,
      vx: -Math.cos(angle) * speed,
      vy: -Math.sin(angle) * speed,
      targetV: baseV,
      baseV,
      phase: Math.random() * Math.PI * 2,
      radius: type === 'thermal' ? 18 : 15,
      alive: true
    });
  }

  function showFeedback(text, color = '#7effd4') {
    state.feedbackText = text;
    state.feedbackColor = color;
    state.feedbackTimer = 1.6;
  }

  function spawnBurst(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 180;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        r: 2 + Math.random() * 3,
        color
      });
    }
  }

  function triggerPulse() {
    if (!state.running || state.pulseCooldown > 0) return;
    state.pulseCooldown = 0.28;
    audio.playPulse();
    const core = getCoreCenter();
    state.pulses.push({
      x: core.x,
      y: core.y,
      r: core.r * 0.8,
      maxR: Math.max(state.width, state.height) * 0.42,
      alpha: 0.9
    });

    // Check if any aligned signal is within pulse range (tighter tolerance in Sector 02+)
    const pulseTol = state.sector === 1 ? 0.85 : Math.max(0.38, 0.65 - (state.sector - 1) * 0.08);
    let hitAny = false;
    for (const sig of state.signals) {
      if (!sig.alive) continue;
      const d = Math.hypot(sig.x - core.x, sig.y - core.y);
      const diff = Math.abs(state.voltage - sig.targetV);
      if (d < state.pulses[state.pulses.length - 1].maxR * 0.95 && diff <= pulseTol && sig.polarity !== state.polarity) {
        neutralizeSignal(sig, true);
        hitAny = true;
      }
    }
    for (const c of state.cornices) {
      if (!c.alive) continue;
      if (Math.hypot(c.x - core.x, c.y - core.y) < state.pulses[state.pulses.length - 1].maxR * 0.95) {
        c.alive = false;
        state.score += 120 * state.combo;
        spawnBurst(c.x, c.y, '#e6f4ff', 20);
        showFeedback('CORNICE SHATTERED! +120', '#7effd4');
        audio.playLock(state.combo);
        hitAny = true;
      }
    }
    if (!hitAny) {
      state.temp = Math.min(-10, state.temp + 0.4);
    }
  }

  function neutralizeSignal(sig, viaPulse) {
    sig.alive = false;
    const bonus = viaPulse ? 150 : 100;
    const accuracyBonus = Math.round(Math.max(0, 1 - Math.abs(state.voltage - sig.targetV)) * 100);
    state.score += (bonus + accuracyBonus) * state.combo;
    state.combo = Math.min(12, state.combo + 1);
    state.sectorProgress += 1;
    state.temp = Math.max(-48.0, state.temp - 0.8);
    if (state.sectorProgress >= 6 + state.sector * 2) {
      state.sector += 1;
      state.sectorProgress = 0;
    }
    const color = sig.type === 'thermal' ? '#ff9f43' : sig.type === 'glitch' ? '#b388ff' : '#5ce1ff';
    spawnBurst(sig.x, sig.y, color, 22);
    showFeedback(`LOCKED! +${bonus * state.combo}`, '#7effd4');
    audio.playLock(state.combo);

    // Lock the matching crevasse bridge on successful opposite-polarity pairing
    const nextBridge =
      state.sector >= 2
        ? state.crevasseBridges.find((b) => !b.locked && b.reqPolarity === sig.polarity)
        : state.crevasseBridges.find((b) => !b.locked);
    if (nextBridge) {
      nextBridge.locked = true;
      if (state.crevasseBridges.every((b) => b.locked)) {
        state.score += 300;
        state.temp = Math.max(-48.0, state.temp - 3.0);
        showFeedback('ALL BRIDGES LOCKED! +300', '#7effd4');
        state.crevasseBridges.forEach((b) => {
          b.locked = false;
          b.reqPolarity = Math.random() < 0.5 ? '+' : '-';
        });
      }
    }
  }

  function damageCore(sig) {
    sig.alive = false;
    state.integrity = Math.max(0, state.integrity - (sig.type === 'thermal' ? 18 : 12));
    state.temp = Math.min(15.0, state.temp + (sig.type === 'thermal' ? 5.5 : 2.5));
    state.combo = 1;
    state.shake = 10;
    spawnBurst(sig.x, sig.y, '#ff4d6d', 26);
    showFeedback(
      sig.polarity === state.polarity ? 'MISMATCH! USE OPPOSITE POLARITY (+ ↔ -)' : 'CORE HIT! TUNE VOLTAGE',
      '#ff4d6d'
    );
    audio.playHit();

    if (state.integrity <= 0) {
      endGame();
    }
  }

  function startGame() {
    audio.init();
    state.running = true;
    state.paused = false;
    overlayPause.classList.remove('active');
    state.voltage = 6.0;
    state.targetDialV = 6.0;
    state.polarity = '+';
    polarityBtn.textContent = 'POLARITY: +';
    state.integrity = 100;
    state.temp = -42.0;
    state.score = 0;
    state.combo = 1;
    state.sector = state.selectedSector || 1;
    state.sectorProgress = 0;
    state.tutorialObjIndex = 0;
    state.spawnTimer = 0.6;
    state.pulseCooldown = 0;
    state.shake = 0;
    state.elapsedTime = 0;
    state.signals = [];
    state.particles = [];
    state.pulses = [];
    state.cornices = [];
    state.corniceTimer = 4.5;
    state.crevasseBridges.forEach((b) => { b.locked = false; });
    overlayStart.classList.remove('active');
    overlayGameOver.classList.remove('active');
    overlayVictory.classList.remove('active');
    updateHUD();
  }

  function triggerLevel1Victory() {
    state.running = false;
    const timeBonus = Math.max(0, Math.round((120 - state.elapsedTime) * 5));
    state.score += timeBonus;
    victoryScoreEl.textContent = state.score;
    victoryIntegrityEl.textContent = `${Math.round(state.integrity)}%`;
    overlayVictory.classList.add('active');
    audio.playVictory();
  }

  function endGame() {
    state.running = false;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(STORAGE_KEY, String(state.bestScore));
    }
    finalScoreEl.textContent = state.score;
    finalBestEl.textContent = state.bestScore;
    finalSectorEl.textContent = state.sector;
    overlayGameOver.classList.add('active');
  }

  function updateHUD() {
    integrityVal.textContent = `${Math.round(state.integrity)}%`;
    integrityBar.style.width = `${state.integrity}%`;
    integrityBar.style.background =
      state.integrity > 55
        ? 'linear-gradient(90deg, #5ce1ff, #7effd4)'
        : state.integrity > 25
        ? 'linear-gradient(90deg, #ff9f43, #ffd166)'
        : 'linear-gradient(90deg, #ff4d6d, #ff758f)';

    tempVal.textContent = `${state.temp.toFixed(1)}°C`;
    sectorVal.textContent = String(state.sector).padStart(2, '0');
    const mins = String(Math.floor(state.elapsedTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.elapsedTime % 60)).padStart(2, '0');
    timerVal.textContent = `${mins}:${secs}`;
    const lockedCount = state.crevasseBridges.filter((b) => b.locked).length;
    bridgeVal.textContent = `${lockedCount}/${state.crevasseBridges.length}`;
    if (state.cornices.length > 0) {
      hazardVal.textContent = '⚠ CORNICE';
      hazardVal.style.color = '#ff4d6d';
    } else {
      hazardVal.textContent = 'CLEAR';
      hazardVal.style.color = '#7effd4';
    }
    scoreVal.textContent = String(state.score).padStart(5, '0');
    comboVal.textContent = `x${state.combo}`;
    voltageReadout.textContent = `${state.voltage.toFixed(2)} V`;
    const motorAV = state.voltage;
    const motorBV = MAX_V - state.voltage;
    motorAVal.textContent = `${motorAV.toFixed(2)} V`;
    motorBVal.textContent = `${motorBV.toFixed(2)} V`;
    motorABar.style.width = `${(motorAV / MAX_V) * 100}%`;
    motorBBar.style.width = `${(motorBV / MAX_V) * 100}%`;

    // Nearest signal target
    const core = getCoreCenter();
    let nearest = null;
    let bestD = Infinity;
    for (const s of state.signals) {
      if (!s.alive) continue;
      const d = Math.hypot(s.x - core.x, s.y - core.y);
      if (d < bestD) {
        bestD = d;
        nearest = s;
      }
    }
    targetReadout.textContent = nearest ? `${nearest.targetV.toFixed(2)} V` : '--.-- V';
  }

  function update(dt) {
    state.time += dt;

    // Snow always drifts
    for (const p of state.snow) {
      p.x += (p.vx + Math.sin(state.time * 1.2 + p.y * 0.01) * 6) * dt;
      p.y += p.vy * dt;
      if (p.x < 0) p.x = state.width;
      if (p.y > state.height) p.y = 0;
    }

    // Moving clouds
    for (const c of state.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.w > state.width) c.x = -c.w;
    }

    // Update independent twin motors based on divided voltage
    state.motorA.voltage = state.voltage;
    state.motorB.voltage = MAX_V - state.voltage;
    [state.motorA, state.motorB].forEach((m, idx) => {
      const wasActive = m.active;
      m.active = m.voltage >= 1.5;
      if (!wasActive && m.active) audio.playMotorActivate();
      const targetRpm = m.active ? 1.2 + m.voltage * 0.95 : 0;
      m.rpm += (targetRpm - m.rpm) * Math.min(1, dt * 8);
      m.angle += m.rpm * dt * (idx === 0 ? 1 : -1);
    });

    if (!state.running || state.paused) return;
    state.elapsedTime += dt;

    // Beginner-friendly objectives in Sector 01
    if (state.sector === 1 && state.tutorialObjIndex < 3) {
      const mA = state.motorA.voltage;
      const b0V = state.crevasseBridges[0].pos * MAX_V;
      if (state.tutorialObjIndex === 0 && Math.abs(mA - 6.0) <= 0.4) {
        state.tutorialObjIndex = 1;
        state.score += 100;
        showFeedback('OBJECTIVE 1 COMPLETE! +100', '#7effd4');
        audio.playLock(1);
      } else if (state.tutorialObjIndex === 1 && Math.abs(b0V - 9.0) <= 0.6) {
        state.tutorialObjIndex = 2;
        state.score += 100;
        showFeedback('BRIDGE 1 ALIGNED! +100', '#7effd4');
        audio.playLock(2);
      } else if (state.tutorialObjIndex === 2 && Math.abs(mA - 9.0) <= 0.4) {
        state.tutorialObjIndex = 3;
        state.score += 150;
        showFeedback('VOLTAGE DIVIDED! +150', '#7effd4');
        audio.playLock(3);
      }
      if (state.tutorialObjIndex >= 3 && state.crevasseBridges.some((b) => b.locked)) {
        triggerLevel1Victory();
      }
    }

    // Keyboard dial tuning (Shift for fine precision)
    const fine = state.keys['ShiftLeft'] || state.keys['ShiftRight'] ? 0.35 : 1;
    const dialSpeed = 6.2 * fine;
    if (state.keys['ArrowLeft'] || state.keys['KeyA'] || state.keys['ArrowDown'] || state.keys['KeyS']) {
      setVoltage(state.targetDialV - dialSpeed * dt);
    }
    if (state.keys['ArrowRight'] || state.keys['KeyD'] || state.keys['ArrowUp'] || state.keys['KeyW']) {
      setVoltage(state.targetDialV + dialSpeed * dt);
    }

    // Smoothly interpolate dial voltage
    const prevV = state.voltage;
    state.voltage += (state.targetDialV - state.voltage) * Math.min(1, dt * 18);
    if (Math.abs(state.voltage - prevV) > 0.01) {
      audio.playDialTick(state.voltage);
    }

    if (state.pulseCooldown > 0) state.pulseCooldown -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);
    if (state.feedbackTimer > 0) state.feedbackTimer -= dt;

    // Spawn signals
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnSignal();
      state.spawnTimer = state.sector === 1 ? 3.0 : Math.max(0.75, 2.2 - state.sector * 0.14);
    }

    const core = getCoreCenter();

    // Update signals
    for (const sig of state.signals) {
      if (!sig.alive) continue;
      sig.x += sig.vx * dt;
      sig.y += sig.vy * dt;

      if (sig.type === 'glitch') {
        sig.phase += dt * 3.2;
        sig.targetV = clamp(sig.baseV + Math.sin(sig.phase) * 1.1, MIN_V, MAX_V);
      }

      const d = Math.hypot(sig.x - core.x, sig.y - core.y);
      if (d <= core.r + sig.radius) {
        const diff = Math.abs(state.voltage - sig.targetV);
        const harmTol = state.sector === 1 ? 0.65 : Math.max(0.28, 0.55 - (state.sector - 1) * 0.08);
        if (sig.type === 'harmonic' && diff <= harmTol && sig.polarity !== state.polarity) {
          neutralizeSignal(sig, false);
        } else {
          damageCore(sig);
        }
      }
    }
    state.signals = state.signals.filter((s) => s.alive);

    // Shearing snow cornices (active in Sector 02+)
    if (state.sector >= 2) {
      state.corniceTimer -= dt;
      if (state.corniceTimer <= 0) {
        const fromLeft = Math.random() < 0.5;
        state.cornices.push({
          x: fromLeft ? -60 : state.width + 60,
          y: core.y + (Math.random() - 0.5) * 90,
          vx: (fromLeft ? 1 : -1) * (95 + state.sector * 15),
          w: 54,
          h: 22,
          alive: true
        });
        state.corniceTimer = Math.max(3.2, 6.5 - state.sector * 0.5);
      }
    }
    for (const c of state.cornices) {
      if (!c.alive) continue;
      c.x += c.vx * dt;

      // Collision with G1126 Sensor Core
      if (Math.hypot(c.x - core.x, c.y - core.y) <= core.r + 24) {
        c.alive = false;
        state.integrity = Math.max(0, state.integrity - 15);
        state.shake = 12;
        spawnBurst(c.x, c.y, '#ff4d6d', 22);
        showFeedback('CORNICE IMPACT! -15%', '#ff4d6d');
        audio.playHit();
        if (state.integrity <= 0) endGame();
        continue;
      }

      // Collision with Twin Motors
      const motorOffset = core.r * 1.9;
      const motorPositions = [
        { x: core.x - motorOffset, y: core.y + core.r * 0.55, data: state.motorA, id: 'A' },
        { x: core.x + motorOffset, y: core.y + core.r * 0.55, data: state.motorB, id: 'B' }
      ];
      let hitMotor = false;
      for (const m of motorPositions) {
        if (Math.hypot(c.x - m.x, c.y - m.y) <= 28) {
          c.alive = false;
          m.data.rpm = 0;
          state.integrity = Math.max(0, state.integrity - 10);
          state.shake = 9;
          spawnBurst(m.x, m.y, '#ff9f43', 18);
          showFeedback(`MOTOR ${m.id} HIT! -10%`, '#ff9f43');
          audio.playHit();
          if (state.integrity <= 0) endGame();
          hitMotor = true;
          break;
        }
      }
      if (hitMotor) continue;

      // Collision with incoming signals (destabilizes trajectory)
      for (const sig of state.signals) {
        if (sig.alive && Math.hypot(c.x - sig.x, c.y - sig.y) <= sig.radius + 22) {
          sig.vy += (Math.random() - 0.5) * 45;
          spawnBurst(sig.x, sig.y, '#bfefff', 6);
        }
      }

      if (c.x < -120 || c.x > state.width + 120) {
        c.alive = false;
      }
    }
    state.cornices = state.cornices.filter((c) => c.alive);

    // Update pulses
    for (const p of state.pulses) {
      p.r += 540 * dt;
      p.alpha = Math.max(0, 1 - p.r / p.maxR);
    }
    state.pulses = state.pulses.filter((p) => p.alpha > 0.02);

    // Update particles
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);

    updateHUD();
  }

  function drawAlpineEnvironment() {
    const w = state.width;
    const h = state.height;

    // Deep blue winter sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#020813');
    sky.addColorStop(0.48, '#081e3a');
    sky.addColorStop(0.82, '#0f345c');
    sky.addColorStop(1, '#184b7a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Pulsing polar aurora & atmospheric light shafts
    const pulse = 0.85 + Math.sin(state.time * 0.8) * 0.15;
    const aurora = ctx.createRadialGradient(
      w * (0.52 + Math.sin(state.time * 0.25) * 0.05),
      h * 0.18,
      20,
      w * 0.55,
      h * 0.2,
      w * 0.6
    );
    aurora.addColorStop(0, `rgba(92, 225, 255, ${0.16 * pulse})`);
    aurora.addColorStop(0.5, `rgba(46, 134, 222, ${0.07 * pulse})`);
    aurora.addColorStop(1, 'rgba(8, 30, 58, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, w, h * 0.65);

    // Moving winter clouds
    for (const c of state.clouds) {
      const cg = ctx.createRadialGradient(c.x, c.y, c.h * 0.2, c.x, c.y, c.w * 0.6);
      cg.addColorStop(0, `rgba(185, 228, 255, ${c.alpha})`);
      cg.addColorStop(1, 'rgba(185, 228, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.55, c.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant frozen mountain range
    const farPeaks = [
      [0, h * 0.68], [w * 0.12, h * 0.42], [w * 0.25, h * 0.58],
      [w * 0.38, h * 0.34], [w * 0.52, h * 0.55], [w * 0.66, h * 0.31],
      [w * 0.8, h * 0.52], [w * 0.92, h * 0.38], [w, h * 0.62], [w, h], [0, h]
    ];
    ctx.fillStyle = '#0b2545';
    ctx.beginPath();
    farPeaks.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();

    // Mid-ground alpine peaks with snow-lit ridges
    const midPeaks = [
      [0, h * 0.76], [w * 0.16, h * 0.5], [w * 0.3, h * 0.66],
      [w * 0.46, h * 0.44], [w * 0.62, h * 0.68], [w * 0.78, h * 0.47],
      [w * 0.94, h * 0.67], [w, h * 0.72], [w, h], [0, h]
    ];
    const mtnGrad = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.85);
    mtnGrad.addColorStop(0, '#194978');
    mtnGrad.addColorStop(1, '#091d36');
    ctx.fillStyle = mtnGrad;
    ctx.beginPath();
    midPeaks.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();

    // Snow caps on mid-ground peaks
    ctx.strokeStyle = 'rgba(205, 240, 255, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < midPeaks.length - 3; i++) {
      const [px, py] = midPeaks[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Snowy glacier landscape at bottom
    const snowGround = ctx.createLinearGradient(0, h * 0.76, 0, h);
    snowGround.addColorStop(0, 'rgba(130, 205, 245, 0.22)');
    snowGround.addColorStop(0.35, 'rgba(24, 72, 118, 0.65)');
    snowGround.addColorStop(1, '#061529');
    ctx.fillStyle = snowGround;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.82);
    ctx.quadraticCurveTo(w * 0.25, h * 0.75, w * 0.52, h * 0.81);
    ctx.quadraticCurveTo(w * 0.78, h * 0.87, w, h * 0.78);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Crystalline ice formations along the glacier basin
    const spires = [
      [w * 0.06, h * 0.84, 18, 48],
      [w * 0.09, h * 0.85, 12, 32],
      [w * 0.41, h * 0.83, 16, 42],
      [w * 0.88, h * 0.82, 20, 54],
      [w * 0.92, h * 0.84, 13, 34]
    ];
    for (const [sx, sy, sw, sh] of spires) {
      const ig = ctx.createLinearGradient(sx, sy - sh, sx, sy);
      ig.addColorStop(0, 'rgba(191, 239, 255, 0.55)');
      ig.addColorStop(1, 'rgba(30, 95, 155, 0.25)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.moveTo(sx - sw * 0.5, sy);
      ctx.lineTo(sx, sy - sh);
      ctx.lineTo(sx + sw * 0.5, sy);
      ctx.closePath();
      ctx.fill();
    }

    // Icy crevasses in the glacier basin
    drawIcyCrevasses(w, h);

    // Icy platforms under the dial and core
    const dial = getDialCenter();
    const core = getCoreCenter();
    drawIcePlatform(dial.x, dial.y + dial.r * 0.92, dial.r * 1.45, 16);
    drawIcePlatform(core.x, core.y + core.r * 1.35, core.r * 2.4, 14);
  }

  function drawIcyCrevasses(w, h) {
    const crevasses =
      state.sector >= 2
        ? [
            [w * 0.1, h * 0.85, w * 0.27, h * 0.99],
            [w * 0.41, h * 0.83, w * 0.58, h * 0.99],
            [w * 0.71, h * 0.84, w * 0.9, h * 0.99]
          ]
        : [
            [w * 0.14, h * 0.86, w * 0.22, h * 0.98],
            [w * 0.46, h * 0.84, w * 0.53, h * 0.99],
            [w * 0.75, h * 0.85, w * 0.84, h * 0.98]
          ];
    for (const [x1, y1, x2, y2] of crevasses) {
      const cg = ctx.createLinearGradient(x1, y1, x2, y2);
      cg.addColorStop(0, 'rgba(92, 225, 255, 0.35)');
      cg.addColorStop(1, 'rgba(2, 8, 19, 0.95)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo((x1 + x2) * 0.52, y1 + 14);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x1 - 12, y2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(191, 239, 255, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo((x1 + x2) * 0.52, y1 + 14);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    drawCrevasseBridges(w, h);
  }

  function getCrevasseBridgeRects(w, h) {
    if (state.sector >= 2) {
      return [
        { x1: w * 0.08, x2: w * 0.29, y: h * 0.89 },
        { x1: w * 0.39, x2: w * 0.6, y: h * 0.87 },
        { x1: w * 0.69, x2: w * 0.91, y: h * 0.88 }
      ];
    }
    return [
      { x1: w * 0.11, x2: w * 0.25, y: h * 0.89 },
      { x1: w * 0.43, x2: w * 0.56, y: h * 0.87 },
      { x1: w * 0.72, x2: w * 0.87, y: h * 0.88 }
    ];
  }

  function drawCrevasseBridges(w, h) {
    const rects = getCrevasseBridgeRects(w, h);
    rects.forEach((b, idx) => {
      const bridge = state.crevasseBridges[idx];
      const wx = b.x1 + (b.x2 - b.x1) * bridge.pos;
      const bridgeV = bridge.pos * MAX_V;
      const synced = Math.abs(bridgeV - state.voltage) <= 1.0;

      // Bridge rail (animated pulse when locked)
      const bridgePulse = bridge.locked ? 0.7 + Math.sin(state.time * 6 + idx) * 0.3 : 1;
      ctx.strokeStyle = bridge.locked
        ? `rgba(126, 255, 212, ${bridgePulse})`
        : synced
        ? 'rgba(92, 225, 255, 0.85)'
        : 'rgba(191, 239, 255, 0.35)';
      ctx.lineWidth = bridge.locked ? 5 + Math.sin(state.time * 6) * 1.2 : 4;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y);
      ctx.lineTo(b.x2, b.y);
      ctx.stroke();

      if (bridge.locked) {
        ctx.fillStyle = '#7effd4';
        ctx.font = '700 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LOCKED', (b.x1 + b.x2) * 0.5, b.y + 15);
      } else if (state.sector >= 2) {
        ctx.fillStyle = '#ff9f43';
        ctx.font = '700 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`REQ: ${bridge.reqPolarity}`, (b.x1 + b.x2) * 0.5, b.y + 15);
      }

      // End anchors
      [b.x1, b.x2].forEach((ax) => {
        ctx.fillStyle = '#0b2545';
        ctx.strokeStyle = '#5ce1ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.rect(ax - 4, b.y - 6, 8, 12);
        ctx.fill();
        ctx.stroke();
      });

      // Movable wiper contact
      if (state.hoveredBridgeIndex === idx || state.activeBridgeIndex === idx) {
        ctx.strokeStyle = 'rgba(191, 239, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, b.y, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = synced ? '#7effd4' : '#bfefff';
      ctx.strokeStyle = '#051526';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, b.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#bfefff';
      ctx.font = '600 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${bridgeV.toFixed(1)}V`, wx, b.y - 12);
    });
  }

  function drawTwinMotors() {
    const core = getCoreCenter();
    const dial = getDialCenter();
    const motorOffset = core.r * 1.9;
    const motors = [
      { id: 'A', x: core.x - motorOffset, y: core.y + core.r * 0.55, data: state.motorA },
      { id: 'B', x: core.x + motorOffset, y: core.y + core.r * 0.55, data: state.motorB }
    ];

    // Power conduit from potentiometer assembly to core
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dial.x + dial.r * 0.85, dial.y);
    ctx.lineTo(core.x - core.r, core.y);
    ctx.stroke();

    for (const m of motors) {
      const { voltage, angle, active } = m.data;
      const share = voltage / MAX_V;
      const overdrive = voltage >= 8.5;

      // Conduit to core (intensity scales with divided voltage)
      ctx.strokeStyle = active
        ? `rgba(92, 225, 255, ${0.2 + share * 0.65})`
        : 'rgba(127, 162, 190, 0.15)';
      ctx.lineWidth = active ? 1.5 + share * 2.5 : 1;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(core.x, core.y);
      ctx.stroke();

      // Overdrive aura
      if (overdrive) {
        ctx.strokeStyle = 'rgba(126, 255, 212, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 21, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Motor housing
      ctx.fillStyle = active ? 'rgba(10, 28, 48, 0.92)' : 'rgba(8, 16, 28, 0.75)';
      ctx.strokeStyle = !active ? '#4a647d' : overdrive ? '#7effd4' : '#5ce1ff';
      ctx.lineWidth = active ? 1.5 + share * 1.2 : 1;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spinning rotor blades (using independent motor angle)
      ctx.strokeStyle = active ? '#bfefff' : '#5a738c';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = angle + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x + Math.cos(a) * 11, m.y + Math.sin(a) * 11);
        ctx.stroke();
      }

      // Divided voltage & state readout under each motor
      const status = !active ? 'STANDBY' : overdrive ? 'OVERDRIVE' : 'ACTIVE';
      ctx.fillStyle = active ? '#bfefff' : '#7fa2be';
      ctx.font = '600 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`M${m.id}: ${voltage.toFixed(1)}V`, m.x, m.y + 28);
      ctx.fillStyle = !active ? '#64748b' : overdrive ? '#7effd4' : '#5ce1ff';
      ctx.fillText(status, m.x, m.y + 40);
    }
  }

  function drawIcePlatform(cx, cy, width, height) {
    const x = cx - width / 2;
    const grad = ctx.createLinearGradient(x, cy, x, cy + height);
    grad.addColorStop(0, 'rgba(180, 238, 255, 0.42)');
    grad.addColorStop(1, 'rgba(42, 128, 185, 0.18)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + 12, cy);
    ctx.lineTo(x + width - 12, cy);
    ctx.lineTo(x + width, cy + height);
    ctx.lineTo(x, cy + height);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(191, 239, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 12, cy);
    ctx.lineTo(x + width - 12, cy);
    ctx.stroke();
  }

  function drawBackground() {
    ctx.clearRect(0, 0, state.width, state.height);
    drawAlpineEnvironment();

    // Subtle telemetry grid
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.04)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x < state.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, state.height);
      ctx.stroke();
    }
    for (let y = 0; y < state.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(state.width, y);
      ctx.stroke();
    }

    // Snow
    for (const p of state.snow) {
      ctx.fillStyle = `rgba(210, 240, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCore() {
    const core = getCoreCenter();

    // Outer sensor rings
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.18)';
    ctx.lineWidth = 1.5;
    [1.6, 2.5, 3.5].forEach((m) => {
      ctx.beginPath();
      ctx.arc(core.x, core.y, core.r * m, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Core glow
    const grad = ctx.createRadialGradient(core.x, core.y, 4, core.x, core.y, core.r * 1.4);
    grad.addColorStop(0, 'rgba(191, 239, 255, 0.95)');
    grad.addColorStop(0.5, 'rgba(92, 225, 255, 0.45)');
    grad.addColorStop(1, 'rgba(92, 225, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(core.x, core.y, core.r * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Core crystal hexagon
    ctx.strokeStyle = '#bfefff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + state.time * 0.25;
      const px = core.x + Math.cos(a) * core.r * 0.72;
      const py = core.y + Math.sin(a) * core.r * 0.72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function drawDial() {
    const dial = getDialCenter();
    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    const norm = (state.voltage - MIN_V) / (MAX_V - MIN_V);
    const valA = startA + norm * (endA - startA);

    // Dial base
    ctx.fillStyle = 'rgba(8, 20, 34, 0.9)';
    ctx.beginPath();
    ctx.arc(dial.x, dial.y, dial.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 225, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tick marks
    for (let i = 0; i <= 12; i++) {
      const a = startA + (i / 12) * (endA - startA);
      const r1 = dial.r * 0.82;
      const r2 = dial.r * 0.94;
      ctx.strokeStyle = i % 3 === 0 ? '#5ce1ff' : 'rgba(191, 239, 255, 0.35)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(dial.x + Math.cos(a) * r1, dial.y + Math.sin(a) * r1);
      ctx.lineTo(dial.x + Math.cos(a) * r2, dial.y + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Active arc
    ctx.strokeStyle = '#5ce1ff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(dial.x, dial.y, dial.r * 0.74, startA, valA);
    ctx.stroke();

    // Needle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dial.x, dial.y);
    ctx.lineTo(dial.x + Math.cos(valA) * dial.r * 0.65, dial.y + Math.sin(valA) * dial.r * 0.65);
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#5ce1ff';
    ctx.beginPath();
    ctx.arc(dial.x, dial.y, 7, 0, Math.PI * 2);
    ctx.fill();

    // Interactive Wiper Contact
    const wx = dial.x + Math.cos(valA) * (dial.r * 0.74);
    const wy = dial.y + Math.sin(valA) * (dial.r * 0.74);
    if (state.wiperHovered || state.wiperSelected) {
      ctx.strokeStyle = 'rgba(191, 239, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = state.wiperSelected ? '#ffffff' : '#bfefff';
    ctx.strokeStyle = '#051526';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Label
    ctx.fillStyle = '#7fa2be';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POTENTIOMETER // G1126', dial.x, dial.y + dial.r + 22);
  }

  function drawSignals() {
    for (const sig of state.signals) {
      const aligned = Math.abs(state.voltage - sig.targetV) <= 0.75;
      const color =
        sig.type === 'thermal' ? '#ff9f43' : sig.type === 'glitch' ? '#b388ff' : '#5ce1ff';

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sig.x, sig.y, sig.radius, 0, Math.PI * 2);
      ctx.fill();

      if (aligned && sig.polarity !== state.polarity) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sig.x, sig.y, sig.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#051526';
      ctx.font = '700 14px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sig.polarity, sig.x, sig.y + 1);
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#e6f4ff';
      ctx.font = '700 12px Consolas, monospace';
      ctx.fillText(`${sig.polarity}${sig.targetV.toFixed(1)}V`, sig.x, sig.y - sig.radius - 8);
    }
  }

  function drawPulsesAndParticles() {
    for (const p of state.pulses) {
      ctx.strokeStyle = `rgba(92, 225, 255, ${p.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawCornices() {
    for (const c of state.cornices) {
      // Warning trajectory line & edge indicator
      const warnAlpha = 0.45 + Math.sin(state.time * 12) * 0.35;
      ctx.strokeStyle = `rgba(255, 77, 109, ${warnAlpha * 0.45})`;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + Math.sign(c.vx) * 140, c.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Warning badge above cornice
      ctx.fillStyle = `rgba(255, 77, 109, ${warnAlpha})`;
      ctx.font = '700 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ CORNICE', clamp(c.x, 48, state.width - 48), c.y - c.h - 6);

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.fillStyle = 'rgba(220, 244, 255, 0.9)';
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-c.w * 0.5, 0);
      ctx.lineTo(-c.w * 0.2, -c.h * 0.6);
      ctx.lineTo(c.w * 0.5, -c.h * 0.2);
      ctx.lineTo(c.w * 0.25, c.h * 0.5);
      ctx.lineTo(-c.w * 0.4, c.h * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground();
    drawTwinMotors();
    drawCore();
    drawDial();
    drawSignals();
    drawCornices();
    drawPulsesAndParticles();
    if (state.running && state.sector === 1) {
      const objs = [
        'OBJECTIVE 1/3: Balance Twin Motors equally (MA: 6.0V | MB: 6.0V)',
        'OBJECTIVE 2/3: Drag Crevasse Bridge 1 slider to 9.0V',
        'OBJECTIVE 3/3: Divide power to MA: 9.0V | MB: 3.0V',
        'OBJECTIVES COMPLETE! Neutralize incoming waves to reach Sector 02'
      ];
      const tip = objs[Math.min(3, state.tutorialObjIndex)];
      ctx.fillStyle = 'rgba(5, 18, 32, 0.78)';
      ctx.fillRect(state.width * 0.5 - 230, 14, 460, 28);
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(state.width * 0.5 - 230, 14, 460, 28);
      ctx.fillStyle = '#bfefff';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tip, state.width * 0.5, 32);
    }
    if (state.feedbackTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.feedbackTimer);
      ctx.fillStyle = state.feedbackColor;
      ctx.font = '700 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.feedbackText, state.width * 0.5, 62);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Input handlers
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerPulse();
    } else if (e.code === 'Escape') {
      togglePause();
    } else if (e.code === 'KeyR') {
      startGame();
    } else if (e.code === 'KeyP') {
      togglePolarity();
    } else if (e.code === 'KeyM') {
      audio.toggleMute();
    }
  });
  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });

  function pointerToDialVoltage(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const dial = getDialCenter();
    const dist = Math.hypot(px - dial.x, py - dial.y);
    if (dist <= dial.r * 1.35) {
      let a = Math.atan2(py - dial.y, px - dial.x);
      const startA = Math.PI * 0.75;
      if (a < startA) a += Math.PI * 2;
      const norm = clamp((a - startA) / (Math.PI * 1.5), 0, 1);
      setVoltage(MIN_V + norm * (MAX_V - MIN_V));
      return true;
    }
    return false;
  }

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    setVoltage(state.targetDialV - Math.sign(e.deltaY) * 0.3);
  }, { passive: false });

  function isOverWiper(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const dial = getDialCenter();
    const startA = Math.PI * 0.75;
    const norm = (state.voltage - MIN_V) / (MAX_V - MIN_V);
    const valA = startA + norm * (Math.PI * 1.5);
    const wx = dial.x + Math.cos(valA) * (dial.r * 0.74);
    const wy = dial.y + Math.sin(valA) * (dial.r * 0.74);
    return Math.hypot(px - wx, py - wy) <= 18;
  }

  function getBridgeWiperAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const rects = getCrevasseBridgeRects(state.width, state.height);
    for (let i = 0; i < rects.length; i++) {
      const b = rects[i];
      const wx = b.x1 + (b.x2 - b.x1) * state.crevasseBridges[i].pos;
      if (Math.hypot(px - wx, py - b.y) <= 16) return i;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (e) => {
    audio.init();
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Click on an incoming signal to trigger Cryo-Pulse
    for (const sig of state.signals) {
      if (sig.alive && Math.hypot(px - sig.x, py - sig.y) <= sig.radius + 16) {
        triggerPulse();
        return;
      }
    }

    const bridgeIdx = getBridgeWiperAt(e.clientX, e.clientY);
    if (bridgeIdx !== -1) {
      state.dragging = true;
      state.activeBridgeIndex = bridgeIdx;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    state.dragging = true;
    state.wiperSelected = isOverWiper(e.clientX, e.clientY);
    state.lastDragX = e.clientX;
    state.lastDragY = e.clientY;
    pointerToDialVoltage(e.clientX, e.clientY);
    canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    state.wiperHovered = isOverWiper(e.clientX, e.clientY);
    state.hoveredBridgeIndex = getBridgeWiperAt(e.clientX, e.clientY);
    if (!state.dragging) {
      canvas.style.cursor = state.wiperHovered || state.hoveredBridgeIndex !== -1 ? 'grab' : 'default';
      return;
    }
    if (state.activeBridgeIndex !== -1) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const b = getCrevasseBridgeRects(state.width, state.height)[state.activeBridgeIndex];
      state.crevasseBridges[state.activeBridgeIndex].pos = clamp((px - b.x1) / (b.x2 - b.x1), 0, 1);
      audio.playDialTick(state.crevasseBridges[state.activeBridgeIndex].pos * MAX_V);
      return;
    }
    if (!pointerToDialVoltage(e.clientX, e.clientY)) {
      const dx = e.clientX - state.lastDragX;
      const dy = e.clientY - state.lastDragY;
      setVoltage(state.targetDialV + (dx - dy * 0.5) * 0.035);
    }
    state.lastDragX = e.clientX;
    state.lastDragY = e.clientY;
  });

  canvas.addEventListener('pointerup', () => {
    state.dragging = false;
    state.wiperSelected = false;
    state.activeBridgeIndex = -1;
    canvas.style.cursor = state.wiperHovered || state.hoveredBridgeIndex !== -1 ? 'grab' : 'default';
  });

  function togglePolarity() {
    state.polarity = state.polarity === '+' ? '-' : '+';
    polarityBtn.textContent = `POLARITY: ${state.polarity}`;
    audio.playDialTick(state.polarity === '+' ? 10 : 2);
  }

  polarityBtn.addEventListener('click', () => {
    audio.init();
    togglePolarity();
  });
  pulseBtn.addEventListener('click', () => {
    audio.init();
    triggerPulse();
  });
  function showMenuView(view) {
    [menuMain, menuLevels, menuInstructions].forEach((v) => v.classList.remove('active'));
    view.classList.add('active');
  }

  document.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.init();
      audio.playClick();
    });
  });

  function togglePause() {
    if (!state.running) return;
    state.paused = !state.paused;
    overlayPause.classList.toggle('active', state.paused);
  }

  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  restartQuickBtn.addEventListener('click', startGame);
  pauseRestartBtn.addEventListener('click', startGame);
  pauseMenuBtn.addEventListener('click', () => {
    state.running = false;
    state.paused = false;
    overlayPause.classList.remove('active');
    overlayStart.classList.add('active');
    showMenuView(menuMain);
  });

  muteBtn.addEventListener('click', () => audio.toggleMute());
  menuSoundBtn.addEventListener('click', () => audio.toggleMute());
  startBtn.addEventListener('click', () => {
    state.selectedSector = 1;
    startGame();
  });
  levelsBtn.addEventListener('click', () => showMenuView(menuLevels));
  instructionsBtn.addEventListener('click', () => showMenuView(menuInstructions));
  backBtns.forEach((btn) => btn.addEventListener('click', () => showMenuView(menuMain)));
  levelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      levelBtns.forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.selectedSector = Number(btn.dataset.sector) || 1;
    });
  });
  levelsPlayBtn.addEventListener('click', startGame);
  exitBtn.addEventListener('click', () => {
    window.close();
    overlayStart.querySelector('.subtitle').textContent =
      'Station G1126 placed on standby. You may close this browser tab.';
  });
  restartBtn.addEventListener('click', startGame);
  nextSectorBtn.addEventListener('click', () => {
    overlayVictory.classList.remove('active');
    state.sector = 2;
    state.sectorProgress = 0;
    state.running = true;
    state.paused = false;
    overlayPause.classList.remove('active');
    showFeedback('SECTOR 02: HIGH-PRESSURE ICEFIELD', '#5ce1ff');
    updateHUD();
  });

  resize();
  requestAnimationFrame(loop);
})();
