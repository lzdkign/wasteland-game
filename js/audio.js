// Narration (ElevenLabs clips, one at a time) + sound effects synthesised in code (no recordings).
import { LINES } from './data.js';
export const Narrator = {
  el: new Audio(), id: null, listeners: new Set(), unlocked: false, queue: [], prio: 0,
  _wire(a) {
    a.preload = 'auto'; a.setAttribute('playsinline', '');
    for (const ev of ['play', 'pause', 'ended', 'error']) a.addEventListener(ev, () => this.emit(ev));
    a.addEventListener('ended', () => { if (a === this.el) this._done(); });
    a.addEventListener('error', () => { // missing clip: keep the caption up for a spoken-length beat, then continue
      if (a !== this.el || !this.id) return; this.missing = true; this.prio = 0;
      const words = ((LINES[this.id] || {}).t || '').split(/\s+/).length, ms = Math.max(1600, Math.min(9000, 400 + words * 280));
      clearTimeout(this._capT); this._capT = setTimeout(() => { if (a === this.el) this._done(); }, ms);
    });
    this.el = a;
  },
  init() { this._wire(this.el); },
  _done() { if (!this.id && !this.queue.length) { this.emit('ended'); return; } clearTimeout(this._capT); this.prio = 0; this.id = null; this.missing = false; this.emit('ended'); const n = this.queue.shift(); if (n) this.play(n.id, n.opt); },
  src(id) { return (window.__AUDIO && window.__AUDIO[id]) || `audio/${id}.mp3`; },
  unlock() { // must run inside a user gesture (iOS)
    if (this.unlocked) return; this.unlocked = true;
    const a = this.el; a.src = this.src('welcome'); a.muted = true;
    const p = a.play(); if (p) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); else a.muted = false;
  },
  // prio: higher interrupts lower. queue:true waits for the current clip.
  // A fresh Audio node per line so a 404/abort from the previous src can't cancel the new one.
  play(id, opt = {}) {
    const { prio = 1, queue = false } = opt;
    if (!LINES[id]) console.warn('no line', id);
    if (this.busy()) {
      if (queue) { this.queue.push({ id, opt: { prio } }); return; }
      if (prio < this.prio) return;
    }
    this.queue.length = 0; this.id = id; this.prio = prio; this.last = id;
    clearTimeout(this._capT); this.missing = false;
    if (this.el) { try { this.el.pause(); } catch (e) {} this.el.removeAttribute('src'); }
    const a = new Audio(); this._wire(a); a.muted = false; a.src = this.src(id);
    a.play().catch(err => { if (a !== this.el) return; console.warn('audio', err && err.message); });
    this.emit('change');
  },
  busy() { return !!this.id && ((this.missing && this._capT) || (this.el && !this.el.paused && !this.el.ended && !this.el.error)); },
  replay() { if (this.last) this.play(this.last, { prio: 9 }); },
  stop() { clearTimeout(this._capT); if (this.el) this.el.pause(); this.queue.length = 0; this.prio = 0; this.id = null; this.missing = false; this.emit('stop'); },
  on(fn) { this.listeners.add(fn); }, emit(ev) { for (const f of this.listeners) f(ev, this.id); },
};

export const Sfx = {
  ctx: null, master: null,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); this.master = c.createGain(); this.master.gain.value = .9; this.master.connect(c.destination);
    // shared noise buffer
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    // wind: two band-passed noise beds with slow gusting
    this.wind = c.createGain(); this.wind.gain.value = .0; this.wind.connect(this.master);
    for (const [f, q, g] of [[380, .6, .55], [1100, 1.2, .2]]) {
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const gg = c.createGain(); gg.gain.value = g; s.connect(bp); bp.connect(gg); gg.connect(this.wind); s.start();
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07 + Math.random() * .05; lg.gain.value = f * .35; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    }
    // deep-zone drone (gets louder the deeper you go)
    this.drone = c.createGain(); this.drone.gain.value = 0; this.drone.connect(this.master);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(this.drone);
    for (const f of [55, 55.7, 82.4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = .05; o.connect(g); g.connect(lp); o.start(); }
  },
  t() { return this.ctx ? this.ctx.currentTime : 0; },
  setAmbience(wind, drone) {
    if (!this.ctx) return; const t = this.t();
    this.wind.gain.setTargetAtTime(wind, t, .8); this.drone.gain.setTargetAtTime(drone, t, 1.5);
  },
  burst({ dur = .03, f = 3000, q = 1, g = .5, type = 'bandpass', at = 0 } = {}) {
    if (!this.ctx) return; const c = this.ctx, t = this.t() + at;
    const s = c.createBufferSource(); s.buffer = this.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const gg = c.createGain(); gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl); fl.connect(gg); gg.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + .02);
  },
  tone(f, dur = .2, { g = .2, type = 'sine', at = 0, slide = 0 } = {}) {
    if (!this.ctx) return; const c = this.ctx, t = this.t() + at, o = c.createOscillator(), gg = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + .015); gg.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(gg); gg.connect(this.master); o.start(t); o.stop(t + dur + .05);
  },
  click() { this.burst({ dur: .012, f: 4200, q: .7, g: .9 }); this.burst({ dur: .006, f: 900, q: 1, g: .5 }); },
  step(soft = 1) { this.burst({ dur: .07, f: 1800 + Math.random() * 900, q: .9, g: .09 * soft }); this.burst({ dur: .05, f: 400, q: 1.5, g: .05 * soft, at: .01 }); },
  chime() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .5, { g: .16, at: i * .11 })); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, .45, { g: .16, type: 'triangle', at: i * .12 })); },
  thud() { this.tone(90, .25, { g: .4, slide: .5 }); this.burst({ dur: .2, f: 300, q: .8, g: .35 }); },
  pop() { this.tone(660, .12, { g: .14, slide: 1.6 }); },
  whir() { this.tone(180, .9, { g: .06, type: 'sawtooth', slide: 1.5 }); },
  // v0.17 D-Rex catch cutscene
  drexGrab() { this.burst({ dur: .18, f: 220, q: .7, g: .45, type: 'lowpass' }); this.tone(70, .3, { g: .35, slide: .6 }); },
  drexChomp() { this.burst({ dur: .09, f: 900, q: 1.2, g: .7 }); this.tone(120, .16, { g: .5, slide: .35 }); this.burst({ dur: .05, f: 2600, q: 2, g: .25 }); },
  drexGulp() { this.tone(160, .42, { g: .45, slide: .3 }); this.tone(70, .5, { g: .3, at: .18, slide: .5 }); },
  creak() { this.tone(70 + Math.random() * 40, 1.6, { g: .05, type: 'sawtooth', slide: .7 }); },
  zip() { this.burst({ dur: .35, f: 2500, q: 2, g: .2 }); this.tone(300, .3, { g: .05, slide: 2 }); },
  // radiation siren: a slow two-tone wail (start/stop)
  siren(on) {
    if (!this.ctx) return;
    if (on) {
      if (this._siren) return; const c = this.ctx, o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 620;
      const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.07, this.t() + .2);
      const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 1.4; const lg = c.createGain(); lg.gain.value = 260;
      lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(this.master); o.start(); lfo.start(); this._siren = { o, lfo, g };
    } else if (this._siren) {
      const t = this.t(); this._siren.g.gain.setTargetAtTime(0, t, .12); this._siren.o.stop(t + .5); this._siren.lfo.stop(t + .5); this._siren = null;
    }
  },
  alarm() { this.tone(880, .28, { g: .1, type: 'square', slide: .55 }); this.tone(520, .32, { g: .08, type: 'square', at: .22, slide: 1.7 }); },
  bark() { this.tone(340, .08, { g: .15, type: 'square', slide: .72 }); this.tone(250, .11, { g: .13, type: 'square', at: .07, slide: .64 }); this.burst({ dur: .07, f: 900, q: 1.8, g: .1 }); },
  // short low rumble used when a zombie gets too close (warning, before the chase)
  growl() { this.tone(90, .55, { g: .22, type: 'sawtooth', slide: .55 }); this.tone(62, .7, { g: .16, type: 'square', slide: .7 }); this.burst({ dur: .4, f: 140, q: .7, g: .28, type: 'lowpass' }); this.burst({ dur: .18, f: 280, q: 1.1, g: .16, at: .22, type: 'lowpass' }); },
  // radio static (looped noise); pass a gain to start/adjust, or false to stop
  static(on, g = .12) {
    if (!this.ctx) return;
    if (on) {
      if (this._static) { this._static.g.gain.setTargetAtTime(g, this.t(), .08); return; }
      const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1600; fl.Q.value = .65;
      const gg = c.createGain(); gg.gain.value = g;
      src.connect(fl); fl.connect(gg); gg.connect(this.master); src.start();
      this._static = { src, fl, g: gg };
    } else if (this._static) {
      const t = this.t(); this._static.g.gain.setTargetAtTime(0, t, .08); this._static.src.stop(t + .4); this._static = null;
    }
  },
  // looping kid-safe chase bed: a soft low pulse + a simple minor ostinato. Fades in/out.
  chaseMusic(on) {
    if (!this.ctx) return;
    if (on) {
      if (this._chase) { this._chase.g.gain.setTargetAtTime(.15, this.t(), .12); return; }
      const c = this.ctx, sr = c.sampleRate, dur = 3.2, n = Math.floor(sr * dur);
      if (!this._chaseB) {
        const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
        const freqs = [164.8, 0, 196, 146.8, 164.8, 220, 196, 130.8, 164.8, 0, 196, 146.8, 174.6, 196, 130.8, 0];
        for (let i = 0; i < n; i++) {
          const tm = i / sr, beat = tm % 0.4, step = Math.floor((tm % dur) / 0.2), f = freqs[step % freqs.length];
          const kick = Math.exp(-beat * 14) * Math.sin(2 * Math.PI * (72 + beat * 30) * 8 * beat);
          const env = f ? Math.exp(-(tm % 0.2) * 7) : 0;
          const note = f ? 0.18 * env * Math.sin(2 * Math.PI * f * tm) : 0;
          const pad = 0.04 * Math.sin(2 * Math.PI * 98 * tm) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.3 * tm));
          d[i] = Math.max(-0.65, Math.min(0.65, kick * 0.32 + note + pad));
        }
        this._chaseB = b;
      }
      const src = c.createBufferSource(); src.buffer = this._chaseB; src.loop = true;
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1400;
      const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.15, this.t() + .28);
      src.connect(fl); fl.connect(g); g.connect(this.master); src.start();
      this._chase = { src, g };
    } else if (this._chase) {
      const tm = this.t(); this._chase.g.gain.setTargetAtTime(0, tm, .18);
      try { this._chase.src.stop(tm + .6); } catch (e) {}
      this._chase = null;
    }
  },
  bunkerRadio(on) {
    if (!this.ctx) return;
    if (on) {
      if (this._radio) { this._radio.g.gain.setTargetAtTime(.06, this.t(), .2); return; }
      const c = this.ctx, sr = c.sampleRate, dur = 8, n = Math.floor(sr * dur);
      if (!this._radioB) {
        const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) {
          const tm = i / sr;
          const pad = 0.12 * Math.sin(2 * Math.PI * 196 * tm) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.2 * tm));
          const pad2 = 0.08 * Math.sin(2 * Math.PI * 246.9 * tm) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.13 * tm + 1));
          const tick = ((tm * 2) % 1 < 0.03) ? 0.04 * Math.sin(2 * Math.PI * 880 * tm) * Math.exp(-((tm * 2) % 1) * 20) : 0;
          d[i] = Math.max(-0.5, Math.min(0.5, pad + pad2 + tick));
        }
        this._radioB = b;
      }
      const src = c.createBufferSource(); src.buffer = this._radioB; src.loop = true;
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1200;
      const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.06, this.t() + .4);
      src.connect(fl); fl.connect(g); g.connect(this.master); src.start();
      this._radio = { src, g };
    } else if (this._radio) {
      const tm = this.t(); this._radio.g.gain.setTargetAtTime(0, tm, .25);
      try { this._radio.src.stop(tm + .8); } catch (e) {}
      this._radio = null;
    }
  },
  // ---- v0.14 lab sounds ----
  fizz(dur = 1.4) { for (let i = 0; i < 14; i++) this.burst({ dur: .05 + Math.random() * .06, f: 2500 + Math.random() * 3500, q: 2, g: .07, at: Math.random() * dur }); this.burst({ dur, f: 5000, q: .4, g: .04, type: 'highpass' }); },
  bloop() { this.tone(240 + Math.random() * 80, .18, { g: .14, slide: 2.2 }); },
  pour() { this.burst({ dur: .5, f: 1200, q: .6, g: .09, type: 'bandpass' }); this.tone(500, .4, { g: .03, slide: 1.4 }); },
  foam() { this.burst({ dur: 1.2, f: 700, q: .5, g: .14, type: 'lowpass' }); for (let i = 0; i < 6; i++) this.bloop && this.tone(200 + i * 40, .15, { g: .08, slide: 2, at: .15 * i }); },
  boom() { this.burst({ dur: .9, f: 160, q: .5, g: .7, type: 'lowpass' }); this.burst({ dur: .35, f: 900, q: .5, g: .35, type: 'bandpass' }); this.tone(70, .8, { g: .5, slide: .4 }); this.tone(400, .25, { g: .08, type: 'square', slide: .3, at: .5 }); this.tone(300, .3, { g: .07, type: 'square', slide: .3, at: .75 }); },
  zap(dur = 1.6) { for (let i = 0; i < 18; i++) this.burst({ dur: .03 + Math.random() * .05, f: 3000 + Math.random() * 4000, q: 3, g: .16, at: Math.random() * dur }); this.tone(60, dur, { g: .07, type: 'sawtooth' }); this.tone(120, dur, { g: .05, type: 'square' }); },
  sparkle() { [1319, 1568, 2093, 1760].forEach((f, i) => this.tone(f, .25, { g: .07, at: i * .07 })); },
  beep(f = 880) { this.tone(f, .12, { g: .12, type: 'square' }); },
  knock() { this.burst({ dur: .06, f: 900, q: 2, g: .4 }); this.burst({ dur: .06, f: 900, q: 2, g: .35, at: .18 }); },
  crank() { this.burst({ dur: .08, f: 1500, q: 4, g: .2 }); this.burst({ dur: .08, f: 1300, q: 4, g: .18, at: .12 }); this.tone(160, .3, { g: .05, type: 'sawtooth', slide: 1.3 }); },
  labHum(on) {
    if (!this.ctx) return;
    if (on && !this._hum) { const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 60; o2.type = 'sine'; o2.frequency.value = 120; g.gain.value = 0; o.connect(g); o2.connect(g); g.connect(this.master); o.start(); o2.start(); g.gain.linearRampToValueAtTime(.025, this.t() + 1); this._hum = { o, o2, g }; }
    else if (!on && this._hum) { const h = this._hum; this._hum = null; h.g.gain.linearRampToValueAtTime(0, this.t() + .5); setTimeout(() => { try { h.o.stop(); h.o2.stop(); } catch (e) {} }, 700); }
  },
  geiger(heat) {
    // heat 0..1 — faster clicks when hotter; silent when put away (don't call)
    if (!this.ctx || heat <= 0) return;
    const now = this.t(), gap = 0.08 + (1 - heat) * 0.85;
    if (this._gT && now - this._gT < gap) return;
    this._gT = now;
    const g = 0.05 + heat * 0.14;
    this.burst({ dur: .012, f: 2800 + heat * 800, q: .6, g, type: 'highpass' });
    this.burst({ dur: .006, f: 1800, q: 1, g: g * .6 });
  },
  // ---- v0.15 D-Rex lab sounds (all synthesized, original) ----
  // looping containment klaxon: a slow rising/falling two-tone horn with a pulsing tremolo
  drexAlarm(on) {
    if (!this.ctx) return;
    if (on) {
      if (this._dAl) return; const c = this.ctx, t = this.t();
      const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.11, t + .4); g.connect(this.master);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(g);
      const oscs = [];
      for (const [f, type, gg] of [[330, 'sawtooth', .5], [331.5, 'square', .25], [660, 'triangle', .18]]) {
        const o = c.createOscillator(); o.type = type; o.frequency.value = f; const og = c.createGain(); og.gain.value = gg; o.connect(og); og.connect(lp); o.start(); oscs.push(o);
        const lfo = c.createOscillator(); lfo.frequency.value = .42; const lg = c.createGain(); lg.gain.value = f * .16; lfo.connect(lg); lg.connect(o.frequency); lfo.start(); oscs.push(lfo);
      }
      const trem = c.createOscillator(); trem.frequency.value = 1.7; const tg = c.createGain(); tg.gain.value = .035; trem.connect(tg); tg.connect(g.gain); trem.start(); oscs.push(trem);
      this._dAl = { g, oscs };
    } else if (this._dAl) {
      const t = this.t(), a = this._dAl; this._dAl = null; a.g.gain.setTargetAtTime(0, t, .25);
      setTimeout(() => { for (const o of a.oscs) { try { o.stop(); } catch (e) {} } }, 900);
    }
  },
  // big round button: a chunky clunk + a deep thunk
  buttonPush() { this.burst({ dur: .05, f: 1400, q: 1.2, g: .5 }); this.tone(140, .35, { g: .35, type: 'sine', slide: .5 }); this.tone(70, .5, { g: .3, type: 'triangle', slide: .6, at: .03 }); },
  // heavy containment doors: hydraulic hiss + grinding rumble + metal clank at the end
  doorHiss(dur = 3.2) {
    if (!this.ctx) return; const c = this.ctx, t = this.t();
    const s = c.createBufferSource(); s.buffer = this.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8;
    bp.frequency.setValueAtTime(5200, t); bp.frequency.exponentialRampToValueAtTime(2400, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .25); g.gain.setValueAtTime(.22, t + dur - .4); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(bp); bp.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + .05);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(40, t + dur);
    const og = c.createGain(); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.14, t + .3); og.gain.linearRampToValueAtTime(0, t + dur); o.connect(og); og.connect(this.master); o.start(t); o.stop(t + dur + .05);
    this.burst({ dur: .5, f: 420, q: 3, g: .45, at: dur - .1 }); this.tone(95, .6, { g: .3, type: 'triangle', slide: .5, at: dur - .1 });
  },
  steamPuff(g = .16, dur = 1.6) { this.burst({ dur, f: 3200, q: .5, g, type: 'highpass' }); },
  // original D-Rex groan: a sad, wheezy, low bellow built from detuned low voices + breathy noise + a slow vibrato
  drexGroan(kind = 'groan') {
    if (!this.ctx) return; const c = this.ctx, t = this.t();
    const bellow = kind === 'bellow', dur = bellow ? 2.6 : 1.9;
    const out = c.createGain(); out.gain.value = 0; out.connect(this.master);
    out.gain.linearRampToValueAtTime(bellow ? .34 : .24, t + (bellow ? .35 : .5)); out.gain.setValueAtTime(bellow ? .34 : .24, t + dur * .6); out.gain.exponentialRampToValueAtTime(.001, t + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.2;
    lp.frequency.setValueAtTime(bellow ? 900 : 520, t); lp.frequency.exponentialRampToValueAtTime(bellow ? 380 : 240, t + dur); lp.connect(out);
    const f0 = bellow ? 82 : 64;
    for (const [mul, type, gg] of [[1, 'sawtooth', .5], [1.006, 'sawtooth', .4], [.5, 'triangle', .5], [1.5, 'square', .08]]) {
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * mul, t);
      o.frequency.linearRampToValueAtTime(f0 * mul * (bellow ? 1.12 : .86), t + dur * .35); o.frequency.linearRampToValueAtTime(f0 * mul * (bellow ? .8 : .72), t + dur);
      const og = c.createGain(); og.gain.value = gg; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .05);
      const vib = c.createOscillator(); vib.frequency.value = bellow ? 5.5 : 4.2; const vg = c.createGain(); vg.gain.value = f0 * mul * .025; vib.connect(vg); vg.connect(o.frequency); vib.start(t); vib.stop(t + dur + .05);
    }
    const n = c.createBufferSource(); n.buffer = this.noise; const nb = c.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = bellow ? 700 : 480; nb.Q.value = 1.2;
    const ng = c.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(.16, t + .4); ng.gain.exponentialRampToValueAtTime(.001, t + dur);
    n.connect(nb); nb.connect(ng); ng.connect(out); n.start(t, Math.random()); n.stop(t + dur + .05);
  },
  // heavy knuckle / foot stomp (limp = the bad right arm lands harder)
  drexStep(limp = false) { const k = limp ? 1.35 : 1; this.tone(52, .42, { g: .42 * k, type: 'sine', slide: .55 }); this.burst({ dur: .22, f: 180, q: .7, g: .3 * k, type: 'lowpass' }); this.burst({ dur: .06, f: 1500, q: 1, g: .08 * k }); },
  animal(id) {
    if (id === 'cow') { this.tone(180, .7, { g: .2, type: 'sawtooth', slide: .55 }); this.tone(120, .85, { g: .14, type: 'square', slide: .6, at: .05 }); this.burst({ dur: .5, f: 200, q: .8, g: .16, type: 'lowpass' }); }
    else if (id === 'owl') { this.tone(420, .28, { g: .16, type: 'sine', slide: .75 }); this.tone(380, .32, { g: .16, type: 'sine', slide: .78, at: .38 }); }
    else if (id === 'dog') { this.bark(); this.tone(280, .12, { g: .12, type: 'square', slide: .7, at: .16 }); }
    else if (id === 'frog') { this.burst({ dur: .12, f: 280, q: 1.4, g: .22, type: 'bandpass' }); this.tone(210, .14, { g: .16, type: 'sine', slide: .5 }); this.burst({ dur: .1, f: 240, q: 1.2, g: .18, type: 'bandpass', at: .16 }); this.tone(190, .12, { g: .14, type: 'sine', slide: .55, at: .16 }); }
  },
};
