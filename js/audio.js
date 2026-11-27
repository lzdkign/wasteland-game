// Narration (ElevenLabs clips, one at a time) + sound effects synthesised in code (no recordings).
import { LINES } from './data.js';
export const Narrator = {
  el: new Audio(), id: null, listeners: new Set(), unlocked: false, queue: [], prio: 0,
  init() {
    const a = this.el; a.preload = 'auto'; a.setAttribute('playsinline', '');
    for (const ev of ['play', 'pause', 'ended', 'error']) a.addEventListener(ev, () => this.emit(ev));
    a.addEventListener('ended', () => { this.prio = 0; const n = this.queue.shift(); if (n) this.play(n.id, n.opt); });
  },
  src(id) { return (window.__AUDIO && window.__AUDIO[id]) || `audio/${id}.mp3`; },
  unlock() { // must run inside a user gesture (iOS)
    if (this.unlocked) return; this.unlocked = true;
    const a = this.el; a.src = this.src('welcome'); a.muted = true;
    const p = a.play(); if (p) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); else a.muted = false;
  },
  // prio: higher interrupts lower. queue:true waits for the current clip.
  play(id, opt = {}) {
    const { prio = 1, queue = false } = opt, a = this.el;
    if (!LINES[id]) console.warn('no line', id);
    if (this.busy()) {
      if (queue) { this.queue.push({ id, opt: { prio } }); return; }
      if (prio < this.prio) return;
    }
    this.queue.length = 0; this.id = id; this.prio = prio; this.last = id;
    a.muted = false; a.src = this.src(id); a.currentTime = 0;
    a.play().catch(err => { console.warn('audio', err && err.message); this.prio = 0; });
    this.emit('change');
  },
  busy() { return this.id && !this.el.paused && !this.el.ended && !this.el.error; },
  replay() { if (this.last) this.play(this.last, { prio: 9 }); },
  stop() { this.el.pause(); this.queue.length = 0; this.prio = 0; this.id = null; this.emit('stop'); },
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
  creak() { this.tone(70 + Math.random() * 40, 1.6, { g: .05, type: 'sawtooth', slide: .7 }); },
  zip() { this.burst({ dur: .35, f: 2500, q: 2, g: .2 }); this.tone(300, .3, { g: .05, slide: 2 }); },
};
