// audio.js — Zero-dependency Web Audio 8-bit SFX & Offline-Rendered Chiptune BGM Engine.

const NOTE_OFFSETS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

function noteFreq(name) {
  if (!name || name === '-') return 0;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(name);
  if (!m) return 0;
  const midi = (parseInt(m[2], 10) + 1) * 12 + NOTE_OFFSETS[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TRACKS = {
  title: {
    bpm: 108,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadVol: 0.045,
    bassVol: 0.055,
    lead: [
      'E5', '-', 'G5', '-', 'B5', '-', 'G5', '-',
      'C5', '-', 'E5', '-', 'A5', '-', 'E5', '-',
      'A4', '-', 'C5', '-', 'E5', '-', 'F5', '-',
      'G5', '-', 'E5', '-', 'D5', '-', '-', '-',
      'E5', '-', 'G5', 'A5', 'B5', '-', 'D6', '-',
      'C6', '-', 'A5', '-', 'E5', '-', '-', '-',
      'F5', '-', 'E5', '-', 'C5', '-', 'A4', '-',
      'B4', '-', 'D5', '-', 'G5', '-', '-', '-',
    ],
    bass: [
      'C3', '-', 'C4', '-', 'C3', '-', 'G3', '-',
      'A2', '-', 'A3', '-', 'A2', '-', 'E3', '-',
      'F2', '-', 'F3', '-', 'F2', '-', 'C3', '-',
      'G2', '-', 'G3', '-', 'G2', '-', 'D3', '-',
      'C3', '-', 'C4', '-', 'C3', '-', 'G3', '-',
      'A2', '-', 'A3', '-', 'A2', '-', 'E3', '-',
      'F2', '-', 'F3', '-', 'F2', '-', 'C3', '-',
      'G2', '-', 'D3', '-', 'G3', '-', '-', '-',
    ],
    hats: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
  },

  lobby: {
    bpm: 102,
    leadWave: 'square',
    bassWave: 'triangle',
    leadVol: 0.024,
    bassVol: 0.052,
    lead: [
      'A4', '-', 'C5', 'E5', '-', 'G5', '-', 'E5',
      'D5', '-', 'B4', '-', 'G4', '-', '-', '-',
      'G4', '-', 'B4', 'D5', '-', 'E5', '-', 'D5',
      'C5', '-', 'A4', '-', 'E4', '-', '-', '-',
      'F4', '-', 'A4', 'C5', '-', 'E5', '-', 'C5',
      'B4', '-', 'D5', '-', 'G5', '-', '-', '-',
      'E5', '-', 'C5', 'A4', '-', 'C5', 'D5', '-',
      'E5', '-', '-', '-', '-', '-', '-', '-',
    ],
    bass: [
      'F2', '-', '-', 'C3', '-', '-', 'F2', '-',
      'G2', '-', '-', 'D3', '-', '-', 'G2', '-',
      'E2', '-', '-', 'B2', '-', '-', 'E2', '-',
      'A2', '-', '-', 'E3', '-', '-', 'A2', '-',
      'D2', '-', '-', 'A2', '-', '-', 'D2', '-',
      'G2', '-', '-', 'D3', '-', '-', 'G2', '-',
      'C3', '-', '-', 'G2', '-', '-', 'C3', '-',
      'C3', '-', 'G2', '-', 'E2', '-', 'G2', '-',
    ],
    hats: [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1],
  },

  battle: {
    bpm: 142,
    leadWave: 'square',
    bassWave: 'sawtooth',
    leadVol: 0.032,
    bassVol: 0.036,
    lead: [
      'A4', 'C5', 'E5', 'A5', 'G5', 'E5', 'C5', 'E5',
      'F5', 'E5', 'D5', 'C5', 'B4', 'C5', 'D5', '-',
      'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5',
      'B4', 'D5', 'E5', 'G#5', 'E5', '-', 'E5', '-',
      'A4', 'C5', 'E5', 'A5', 'C6', 'B5', 'A5', 'G5',
      'F5', 'D5', 'A4', 'F5', 'E5', 'C5', 'A4', '-',
      'D5', 'E5', 'F5', 'D5', 'E5', 'D5', 'C5', 'B4',
      'A4', '-', 'E5', '-', 'A5', '-', '-', '-',
    ],
    bass: [
      'A2', 'A2', 'A3', 'A2', 'A2', 'A3', 'A2', 'A3',
      'F2', 'F2', 'F3', 'F2', 'G2', 'G2', 'G3', 'G2',
      'D2', 'D2', 'D3', 'D2', 'D2', 'D3', 'D2', 'D3',
      'E2', 'E2', 'E3', 'E2', 'E2', 'G#2', 'B2', 'E3',
      'A2', 'A2', 'A3', 'A2', 'A2', 'A3', 'G2', 'G2',
      'F2', 'F2', 'F3', 'F2', 'E2', 'E2', 'E3', 'E2',
      'D2', 'D2', 'D3', 'D2', 'E2', 'E2', 'E3', 'E2',
      'A2', '-', 'E2', '-', 'A2', '-', '-', '-',
    ],
    hats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1],
  },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this._unlockedBuffer = false;
    this._keepAlive = null;
    this._bgmGain = null;
    this._bgmSource = null;
    this._trackBuffers = new Map();
    this._rendering = new Set();
    this._currentTrack = null;

    // Pre-unlock AudioContext on earliest gesture and recover audio when returning from another app/tab
    const earlyUnlock = () => this.unlock();
    window.addEventListener('pointerdown', earlyUnlock, { capture: true, passive: true });
    window.addEventListener('pointermove', earlyUnlock, { capture: true, passive: true, once: true });
    window.addEventListener('keydown', earlyUnlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.recover(true);
    });
    window.addEventListener('pageshow', () => this.recover(true));
    window.addEventListener('focus', () => this.recover(true));
    window.__corporateClimbAudioRecover = () => this.recover(true);
  }

  _resetContext() {
    this._stopLoop();
    if (this._keepAlive) {
      try {
        this._keepAlive.ks.stop();
        this._keepAlive.ks.disconnect();
      } catch {}
      this._keepAlive = null;
    }
    if (this._bgmGain) {
      try {
        this._bgmGain.disconnect();
      } catch {}
      this._bgmGain = null;
    }
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      try {
        old.onstatechange = null;
        old.close();
      } catch {}
    }
    this._unlockedBuffer = false;
  }

  recover(fromSystem = false) {
    if (!this.enabled || !this.ctx) return;
    if (this._recoverTimer) {
      clearTimeout(this._recoverTimer);
      this._recoverTimer = null;
    }
    const finishRecover = () => {
      if (!this.ctx || !this.enabled) return;
      this._ensureKeepAlive();
      if (this._currentTrack && this.bgmEnabled && (!this._bgmSource || fromSystem)) {
        this._startLoop(this._currentTrack);
      }
    };
    const t0 = this.ctx.currentTime;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().then(finishRecover).catch(() => {});
    } else if (this.ctx.state === 'running') {
      finishRecover();
    }
    if (fromSystem) {
      // Verify the WebAudio render thread is actually advancing; on iOS lock/unlock
      // WebKit can leave the old AudioContext frozen even when state === 'running'.
      this._recoverTimer = setTimeout(() => {
        this._recoverTimer = null;
        if (!this.enabled || !this.ctx) return;
        const frozen = this.ctx.state !== 'running' || this.ctx.currentTime <= t0 + 0.001;
        if (frozen) {
          this._resetContext();
          this.unlock();
        }
      }, 220);
    }
  }

  _ensureKeepAlive() {
    if (!this.ctx || this._keepAlive) return;
    try {
      const ks = this.ctx.createConstantSource ? this.ctx.createConstantSource() : this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      kg.gain.setValueAtTime(0, this.ctx.currentTime);
      ks.connect(kg);
      kg.connect(this.ctx.destination);
      ks.onended = () => {
        if (this._keepAlive?.ks === ks) this._keepAlive = null;
      };
      ks.start(0);
      this._keepAlive = { ks, kg };
    } catch {}
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx({ latencyHint: 'interactive' });
        } catch {
          this.ctx = new AudioCtx();
        }
        if (this.ctx) {
          this.ctx.onstatechange = () => {
            if (this.ctx && this.ctx.state === 'running' && this.enabled) {
              this._ensureKeepAlive();
              if (this._currentTrack && this.bgmEnabled && !this._bgmSource) {
                this._startLoop(this._currentTrack);
              }
            }
          };
        }
      }
    }
    if (!this.ctx) return;

    if (!this._bgmGain) {
      this._bgmGain = this.ctx.createGain();
      this._bgmGain.gain.setValueAtTime(this.bgmEnabled ? 0.85 : 0, this.ctx.currentTime);
      this._bgmGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().then(() => {
        this._ensureKeepAlive();
        if (this._currentTrack && !this._bgmSource && this.bgmEnabled && this.enabled) {
          this._startLoop(this._currentTrack);
        }
      }).catch(() => {});
    }

    if (!this._unlockedBuffer) {
      try {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this._unlockedBuffer = true;
      } catch {}
    }

    this._ensureKeepAlive();

    if (this._currentTrack && !this._bgmSource && this.bgmEnabled && this.ctx.state === 'running') {
      this._startLoop(this._currentTrack);
    }
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (!this.bgmEnabled || !this.enabled) {
      this._stopLoop();
      if (this._bgmGain && this.ctx) {
        this._bgmGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
    } else {
      this.unlock();
      if (this._bgmGain && this.ctx) {
        this._bgmGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
      }
      if (this._currentTrack) {
        this._startLoop(this._currentTrack);
      }
    }
    return this.bgmEnabled;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this._stopLoop();
      if (this._bgmGain && this.ctx) {
        this._bgmGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
    } else {
      this.unlock();
      if (this._bgmGain && this.ctx) {
        this._bgmGain.gain.setValueAtTime(this.bgmEnabled ? 0.85 : 0, this.ctx.currentTime);
      }
      if (this._currentTrack && this.bgmEnabled) {
        this._startLoop(this._currentTrack);
      }
    }
    return this.enabled;
  }

  playTrack(name) {
    if (this._currentTrack === name) return;
    this._currentTrack = TRACKS[name] ? name : null;
    this._stopLoop();
    if (!this._currentTrack || !this.enabled || !this.bgmEnabled) return;
    if (this.ctx && this.ctx.state === 'running') {
      this._startLoop(this._currentTrack);
    }
  }

  _stopLoop() {
    if (this._bgmSource) {
      try {
        this._bgmSource.stop();
        this._bgmSource.disconnect();
      } catch {}
      this._bgmSource = null;
    }
  }

  async _startLoop(name) {
    if (!this.ctx || !this._bgmGain || !this.enabled) return;
    if (!this._trackBuffers.has(name)) {
      if (this._rendering.has(name)) return;
      this._rendering.add(name);
      const buf = await this._renderTrackOffline(name);
      this._rendering.delete(name);
      if (buf) this._trackBuffers.set(name, buf);
      if (this._currentTrack !== name || !this.enabled || !this.ctx) return;
    }
    const buffer = this._trackBuffers.get(name);
    if (!buffer) return;
    this._stopLoop();
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.onended = () => {
      if (this._bgmSource === src) this._bgmSource = null;
    };
    src.connect(this._bgmGain);
    src.start(0);
    this._bgmSource = src;
  }

  async _renderTrackOffline(name) {
    const track = TRACKS[name];
    if (!track) return null;
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtx) return null;

    const stepSec = 60 / track.bpm / 2;
    const totalSec = track.lead.length * stepSec;
    const sampleRate = this.ctx?.sampleRate || 44100;
    const length = Math.ceil(totalSec * sampleRate);
    const offline = new OfflineCtx(1, length, sampleRate);

    // Pre-generate 30ms white noise buffer for hi-hats
    const hatLen = Math.floor(sampleRate * 0.03);
    const noiseBuf = offline.createBuffer(1, hatLen, sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < hatLen; i++) nd[i] = Math.random() * 2 - 1;

    const hatFilter = offline.createBiquadFilter();
    hatFilter.type = 'highpass';
    hatFilter.frequency.setValueAtTime(6000, 0);
    hatFilter.connect(offline.destination);

    const scheduleOsc = (freq, dur, wave, vol, when) => {
      const osc = offline.createOscillator();
      const g = offline.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, when);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, Math.min(totalSec - 0.005, when + dur));
      osc.connect(g);
      g.connect(offline.destination);
      osc.start(when);
      osc.stop(Math.min(totalSec, when + dur + 0.01));
    };

    for (let i = 0; i < track.lead.length; i++) {
      const when = i * stepSec;
      const lf = noteFreq(track.lead[i]);
      if (lf > 0) scheduleOsc(lf, stepSec * 0.88, track.leadWave, track.leadVol, when);
      const bf = noteFreq(track.bass[i]);
      if (bf > 0) scheduleOsc(bf, stepSec * 0.85, track.bassWave, track.bassVol, when);
      if (track.hats[i % track.hats.length]) {
        const hs = offline.createBufferSource();
        hs.buffer = noiseBuf;
        const hg = offline.createGain();
        hg.gain.setValueAtTime(0.012, when);
        hg.gain.exponentialRampToValueAtTime(0.0001, Math.min(totalSec, when + 0.028));
        hs.connect(hg);
        hg.connect(hatFilter);
        hs.start(when);
        hs.stop(Math.min(totalSec, when + 0.03));
      }
    }

    try {
      return await offline.startRendering();
    } catch {
      return null;
    }
  }

  _tone(freq, duration, type = 'square', volume = 0.08, delay = 0, slideTo = null) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {}
    };

    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  blip() {
    this._tone(680, 0.035, 'square', 0.04);
  }

  confirm() {
    this._tone(523.25, 0.06, 'square', 0.07, 0);
    this._tone(783.99, 0.08, 'square', 0.07, 0.05);
  }

  cancel() {
    this._tone(392, 0.06, 'square', 0.06, 0);
    this._tone(261.63, 0.08, 'square', 0.06, 0.05);
  }

  itemGet() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.11, 'square', 0.08, idx * 0.085);
    });
  }

  heal() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this._tone(n, 0.09, 'triangle', 0.09, idx * 0.065);
    });
  }

  unlockGate() {
    this._tone(587.33, 0.08, 'square', 0.07, 0);
    this._tone(880, 0.14, 'square', 0.08, 0.08);
  }

  battleStart() {
    const seq = [330, 392, 493.88, 659.25, 587.33, 783.99];
    seq.forEach((n, i) => {
      this._tone(n, 0.09, 'sawtooth', 0.07, i * 0.075);
    });
  }

  hit() {
    this._tone(220, 0.12, 'sawtooth', 0.09, 0, 75);
  }

  enemyHit() {
    this._tone(160, 0.15, 'square', 0.09, 0, 55);
  }

  promotion() {
    const fanfare = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.48, 0.64];
    fanfare.forEach((n, i) => {
      this._tone(n, i === 5 ? 0.32 : 0.1, 'square', 0.085, times[i]);
    });
  }
}

export const audio = new SoundEngine();
