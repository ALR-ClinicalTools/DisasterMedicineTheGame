/* ==========================================================================
   EMT Post Triage HD — Synthesized 16-Bit WebAudio Sound Effects Engine
   Zero external audio files; works 100% offline.
   ========================================================================== */
(function () {
  class TacticalAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    _ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _tone(freq, dur, type = 'square', gainVal = 0.055, delay = 0, slideTo = null) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted) this.click();
      return this.muted;
    }

    click() {
      this._tone(620, 0.045, 'square', 0.035, 0, 740);
    }

    scan() {
      this._tone(880, 0.07, 'sine', 0.05, 0);
      this._tone(1174, 0.08, 'sine', 0.045, 0.07);
    }

    tag() {
      this._tone(523.25, 0.06, 'triangle', 0.06, 0);
      this._tone(783.99, 0.11, 'triangle', 0.06, 0.06);
    }

    lsiOk() {
      this._tone(523.25, 0.08, 'triangle', 0.065, 0);
      this._tone(659.25, 0.08, 'triangle', 0.065, 0.08);
      this._tone(783.99, 0.14, 'triangle', 0.065, 0.16);
    }

    warn() {
      this._tone(340, 0.12, 'sawtooth', 0.055, 0, 260);
      this._tone(260, 0.16, 'sawtooth', 0.055, 0.13, 210);
    }

    hazard() {
      this._tone(180, 0.25, 'sawtooth', 0.075, 0, 110);
      this._tone(220, 0.22, 'square', 0.06, 0.26, 130);
      this._tone(180, 0.30, 'sawtooth', 0.075, 0.50, 95);
    }

    siren() {
      this._tone(660, 0.18, 'sine', 0.055, 0, 960);
      this._tone(960, 0.18, 'sine', 0.055, 0.18, 660);
    }

    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, 0.16, 'triangle', 0.065, i * 0.11);
      });
    }
  }

  window.TACTICAL_AUDIO = new TacticalAudio();
})();
