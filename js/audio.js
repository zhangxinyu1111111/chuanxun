/* ============================================================
   Milk · 传讯 — 音乐合成引擎（纯 Web Audio，无外链）
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;

  class MusicEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.delay = null;
      this.wet = null;
      this.feedback = null;
      this.timer = 0;
      this.playing = false;
      this.index = 0;
      this.nextTime = 0;
      this.step = 0;
      this.startedAt = 0;
      this.loopLen = 0;
      this._volume = 0.7;
      this._muted = false;
    }

    ensure() {
      if (this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error("no webaudio");
      const ctx = new AC();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this._volume * 0.24;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      master.connect(analyser);
      analyser.connect(ctx.destination);

      // airy feedback delay
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      master.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(analyser);

      this.master = master;
      this.analyser = analyser;
      this.delay = delay;
      this.wet = wet;
      this.feedback = fb;
      return ctx;
    }

    resume() {
      const ctx = this.ensure();
      if (ctx.state === "suspended") ctx.resume();
    }

    track(i) { return M.data.TRACKS[i] || M.data.TRACKS[0]; }

    play(i) {
      try {
        const ctx = this.ensure();
        if (ctx.state === "suspended") ctx.resume();
      } catch (e) { return false; }
      this.stop(true);
      const idx = typeof i === "number" ? i : this.index;
      this.index = idx;
      const t = this.track(idx);
      this.playing = true;
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.08;
      this.startedAt = this.ctx.currentTime;
      this.loopLen = (30 / t.bpm) * t.pattern.length;
      this._schedule();
      this.timer = setInterval(() => this._schedule(), 120);
      this._fade(1);
      return true;
    }

    pause() {
      if (!this.playing) return;
      this.playing = false;
      clearInterval(this.timer);
      this.timer = 0;
      this._fade(0, 0.25);
    }

    stop(silent) {
      clearInterval(this.timer);
      this.timer = 0;
      if (this.playing || !silent) this._fade(0, 0.18);
      this.playing = false;
    }

    toggle(i) {
      if (this.playing && (i === undefined || i === this.index)) this.pause();
      else this.play(i);
      return this.playing;
    }

    setVolume(v) {
      this._volume = Math.max(0, Math.min(1, v));
      if (this.master && this.ctx) {
        const target = this.playing ? this._volume * 0.24 : 0;
        this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
      }
    }

    get volume() { return this._volume; }

    position() {
      if (!this.ctx || !this.loopLen) return 0;
      if (!this.playing) return this._pausedAt || 0;
      return (this.ctx.currentTime - this.startedAt) % this.loopLen;
    }

    loopLength() {
      const t = this.track(this.index);
      return (30 / t.bpm) * t.pattern.length;
    }

    getSpectrum() {
      if (!this.analyser) return null;
      const arr = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(arr);
      return arr;
    }

    _fade(to, time) {
      if (!this.master || !this.ctx) return;
      const target = to * this._volume * 0.24;
      try { this.master.gain.cancelScheduledValues(this.ctx.currentTime); } catch (e) {}
      this.master.gain.setTargetAtTime(target, this.ctx.currentTime, time || 0.1);
    }

    _schedule() {
      if (!this.playing || !this.ctx) return;
      const t = this.track(this.index);
      const stepDur = 30 / t.bpm;
      while (this.nextTime < this.ctx.currentTime + 0.45) {
        this._noteAt(this.nextTime, t, this.step);
        this.nextTime += stepDur;
        this.step = (this.step + 1) % t.pattern.length;
      }
    }

    _noteAt(time, track, step) {
      const ctx = this.ctx;
      const deg = track.pattern[step];
      if (deg == null || deg < 0) return;
      const midi = track.root + deg;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const stepDur = 30 / track.bpm;

      // main pluck
      const osc = ctx.createOscillator();
      osc.type = track.wave || "triangle";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(0.16, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 1.9);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2400;
      osc.connect(lp); lp.connect(g); g.connect(this.master);
      osc.start(time); osc.stop(time + stepDur * 2);

      // soft fifth shimmer on strong beats
      if (step % 4 === 0) {
        const o2 = ctx.createOscillator();
        o2.type = "sine";
        o2.frequency.value = freq * 2;
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.0001, time);
        g2.gain.exponentialRampToValueAtTime(0.035, time + 0.03);
        g2.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 2.6);
        o2.connect(g2); g2.connect(this.master);
        o2.start(time); o2.stop(time + stepDur * 3);
      }

      // low pad at loop start
      if (step === 0) {
        const bass = ctx.createOscillator();
        bass.type = "sine";
        bass.frequency.value = freq / 2;
        const gb = ctx.createGain();
        gb.gain.setValueAtTime(0.0001, time);
        gb.gain.exponentialRampToValueAtTime(0.05, time + 0.2);
        gb.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * track.pattern.length * 0.9);
        bass.connect(gb); gb.connect(this.master);
        bass.start(time); bass.stop(time + stepDur * track.pattern.length);
      }
    }
  }

  M.audio = new MusicEngine();
})();
