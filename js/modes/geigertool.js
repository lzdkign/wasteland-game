// Handheld Geiger counter: a big picture button, a realistic on-screen dial, and clicks
// that speed up near radiation (reactor, red zone, warning signs, Dark Grass, hot spots).
// Silent when put away. Not the Geiger Hunt mini-game.
import * as THREE from 'three';
import { iconURL } from '../icons.js';
import { bindPress } from '../ui.js';
import { RINGS, TRAIL } from '../world.js';

function heatAt(p, ctx) {
  let h = 0;
  for (const s of ctx.rads || []) {
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    h = Math.max(h, Math.exp(-(d * d) / 36));
  }
  const A = RINGS.find(r => r.id === 'A');
  if (A) {
    const d = Math.hypot(p.x - A.cx, p.z - A.cz);
    if (d < A.r) h = Math.max(h, 0.5 + 0.5 * (1 - d / A.r));
    else h = Math.max(h, Math.exp(-((d - A.r) * (d - A.r)) / 90) * 0.5);
  }
  // the old reactor sits at the heart of ring A
  const rd = Math.hypot(p.x - 64, p.z - 22);
  h = Math.max(h, Math.exp(-(rd * rd) / 80) * 0.95);
  if (ctx.realm === 'deep') {
    const s = Math.max(0, -p.z);
    h = Math.max(h, 0.28 + 0.55 * (1 - Math.exp(-s / 500)));
  } else if (TRAIL) {
    const d = Math.hypot(p.x - TRAIL.x, p.z - TRAIL.z);
    if (d < 18) h = Math.max(h, 0.22 * (1 - d / 18));
  }
  return Math.min(1, h);
}

const geigertool = {
  id: 'geigertool', on: false, t: 0, heat: 0, saidHot: -1e9,
  build(ctx) {
    this.ctx = ctx;
    const btn = this.btn = document.createElement('button');
    btn.id = 'gtoolbtn'; btn.setAttribute('aria-label', 'Geiger counter');
    btn.innerHTML = `<img src="${iconURL('geiger', { col: '#161616', size: 128 })}" alt="">`;
    document.body.appendChild(btn);
    bindPress(btn, () => this.toggle());
    const dial = this.dial = document.createElement('div');
    dial.id = 'gtooldial';
    dial.innerHTML = `<div class="gd-body"><i class="gd-trefoil"></i><div class="gd-face"><b class="gd-needle"></b><s></s></div><em>GEIGER</em></div>`;
    document.body.appendChild(dial);
    const tr = dial.querySelector('.gd-trefoil');
    tr.style.backgroundImage = `url(${iconURL('trefoil', { col: '#161616', bg: '#e2b51c', size: 96 })})`;
    ctx.geigertool = this;
  },
  ready() {},
  toggle() {
    const ctx = this.ctx;
    this.on = !this.on;
    this.btn.classList.toggle('on', this.on);
    this.dial.classList.toggle('on', this.on);
    ctx.Sfx.click();
    ctx.Narrator.play(this.on ? 'geiger_out' : 'geiger_away', { prio: 6 });
  },
  update(dt, ctx) {
    if (!this.on) return;
    this.t += dt;
    const p = ctx.hero.pos;
    this.heat += (heatAt(p, ctx) - this.heat) * (1 - Math.exp(-dt * 4));
    const ang = -80 + this.heat * 160; // -80deg quiet, +80deg hot (stays above horizontal)
    this.dial.querySelector('.gd-needle').style.transform = `rotate(${ang}deg)`;
    this.dial.style.setProperty('--h', this.heat.toFixed(3));
    ctx.Sfx.geiger(this.heat);
    if (this.heat > 0.72 && this.t - this.saidHot > 18) { this.saidHot = this.t; ctx.Narrator.play('geiger_hot', { prio: 5 }); }
  },
};
export default geigertool;
