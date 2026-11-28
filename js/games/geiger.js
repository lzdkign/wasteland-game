// Geiger Hunt: a glowing crate is buried in the field. The Geiger counter clicks faster the closer
// the explorer gets; dig with the shovel (or say "dig") when it's clicking like crazy. When a crate
// pops up, count the stars inside and tap the number. Find 3 crates (and count them) to win.
import * as THREE from 'three';
import { beacon } from './marker.js';
import { model } from '../assets.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { HINT_T, shuffle, threeAround, praise } from './easy.js';

const AREA = { x: 47, z: 76, r: 9.5 }, ROUNDS = 3, DIG_R = 1.9;

export default {
  id: 'geiger', icon: 'geiger', color: '#9fdc6a', pos: { x: 38.5, z: 81 }, narr: 'game_geiger', radius: 3.2,
  build(ctx) {
    const { scene } = ctx; this.ctx = ctx;
    this.marker = beacon(scene, this.pos.x, this.pos.z, 'geiger', this.color);
    const stakeG = new THREE.CylinderGeometry(.025, .025, .9, 5); stakeG.translate(0, .45, 0);
    const flagG = new THREE.PlaneGeometry(.22, .14); flagG.translate(.12, .8, 0);
    const n = 18, st = new THREE.InstancedMesh(stakeG, M.paint(0x6b5a44, .8), n), fl = new THREE.InstancedMesh(flagG, new THREE.MeshStandardMaterial({ color: 0xf2c318, side: THREE.DoubleSide, roughness: .8 }), n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = AREA.x + Math.cos(a) * (AREA.r + 1.5), z = AREA.z + Math.sin(a) * (AREA.r + 1.5); m4.compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - .5) * .15, a, (Math.random() - .5) * .15)), new THREE.Vector3(1, 1, 1)); st.setMatrixAt(i, m4); fl.setMatrixAt(i, m4); }
    st.castShadow = true; scene.add(st, fl);
    this.crate = new THREE.Group(); const c = model('old_military_crate'); this.crate.add(c); this.crate.visible = false; scene.add(this.crate);
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const g = glowC.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(160,255,120,1)'); gr.addColorStop(1, 'rgba(160,255,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.glow.scale.setScalar(2.6); this.crate.add(this.glow);
    this.holes = []; this.holeMat = new THREE.MeshStandardMaterial({ color: 0x3b2e22, roughness: 1, transparent: true, opacity: .85, depthWrite: false });
    const el = this.el = document.createElement('div'); el.id = 'geiger'; el.innerHTML = `
      <div class="gc-body"><div class="gc-dial"><div class="gc-needle"></div></div><div class="gc-leds">${'<i></i>'.repeat(8)}</div></div>
      <div class="gc-found">${'<b></b>'.repeat(ROUNDS)}</div>`;
    document.body.appendChild(el);
    el.querySelectorAll('.gc-found b').forEach(b => b.style.backgroundImage = `url(${iconURL('star', { col: '#f2c318', size: 96 })})`);
    this.starURL = iconURL('star', { col: '#f2c318', size: 160 });
    const cov = this.cov = document.createElement('div'); cov.id = 'gcountov';
    cov.innerHTML = `<div class="gc-panel">
      <div class="gc-stars"></div>
      <div class="gc-nums"></div>
    </div>`;
    document.body.appendChild(cov);
    cov.querySelector('.gc-nums').addEventListener('pointerdown', e => { const b = e.target.closest('.nb'); if (!b) return; e.preventDefault(); this.answer(+b.dataset.n); });
  },
  start(ctx) {
    this.ctx = ctx; this.active = true; this.found = 0; this.acc = 0; this.idle = 0; this.lastWrong = -99; this.t = 0; this.level = 0;
    this.state = 'hunt'; this.amount = 0; this.busy = false; this.want = 0; this.misses = 0; this.askMiss = 0; this.token = (this.token || 0) + 1;
    this.skill = ctx.points.has('geiger_win') ? 1 : 0; this.usedAmt = [];
    this.marker.visible = false; this.el.classList.add('on'); this.el.querySelectorAll('.gc-found b').forEach(b => b.classList.remove('got'));
    this.cov.classList.remove('on'); this.cov.querySelectorAll('.nb').forEach(b => b.classList.remove('hint', 'nope', 'lit'));
    this.hide(ctx); ctx.Narrator.play(ctx.points.has('geiger_win') ? 'geiger_again' : 'geiger_intro', { prio: 4 });
    ctx.ui.setAction({ icon: 'shovel', color: '#9fdc6a', onTap: () => this.dig(ctx) });
    ctx.ui.setExit(() => this.stop(ctx, true));
    ctx.voice && ctx.voice.listen({ dig: () => this.dig(ctx), here: () => this.dig(ctx) });
    return true;
  },
  hide(ctx) {
    const h = ctx.hero.pos;
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * AREA.r, x = AREA.x + Math.cos(a) * d, z = AREA.z + Math.sin(a) * d;
      if (Math.hypot(x - h.x, z - h.z) > 5.5 || k === 39) { this.target = new THREE.Vector2(x, z); break; }
    }
    this.state = 'hunt'; this.idle = 0; this.busy = false; this.cov.classList.remove('on');
  },
  dig(ctx) {
    if (!this.active || this.busy || this.state !== 'hunt') return;
    const h = ctx.hero.pos, d = Math.hypot(h.x - this.target.x, h.z - this.target.y);
    ctx.hero.dig(); ctx.Sfx.thud();
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.35 + Math.random() * .1, 14), this.holeMat); hole.rotation.x = -Math.PI / 2;
    const fx = h.x + Math.sin(ctx.hero.heading) * .5, fz = h.z + Math.cos(ctx.hero.heading) * .5; hole.position.set(fx, heightAt(fx, fz) + .03, fz); ctx.scene.add(hole); this.holes.push(hole);
    if (d < DIG_R) return this.reveal(ctx);
    if (this.t - this.lastWrong > 7) { ctx.Narrator.play('geiger_wrong', { prio: 3 }); this.lastWrong = this.t; }
  },
  forceDig(ctx) { const h = (ctx || this.ctx).hero.pos; this.target.set(h.x, h.z); this.dig(ctx || this.ctx); },
  reveal(ctx) {
    this.busy = true; const { x, y: z } = this.target, y = heightAt(x, z);
    this.crate.position.set(x, y - .7, z); this.crate.rotation.y = Math.random() * 6; this.crate.visible = true; this.rise = 0;
    ctx.Sfx.chime();
    this.amount = this.want = this.pickAmount();
    this.showCount(ctx);
  },
  pickAmount() {
    const max = this.skill <= 0 ? 5 : this.skill === 1 ? 8 : 10;
    const min = this.skill <= 0 ? 1 : this.skill === 1 ? 3 : 5;
    const opts = [];
    for (let n = min; n <= max; n++) if (!this.usedAmt.includes(n)) opts.push(n);
    const n = (opts.length ? shuffle(opts) : shuffle([...Array(max - min + 1)].map((_, i) => i + min)))[0];
    this.usedAmt.push(n); return n;
  },
  dealNums() {
    const opts = threeAround(this.amount, 1, this.skill <= 0 ? 5 : 10);
    const box = this.cov.querySelector('.gc-nums');
    box.innerHTML = opts.map(n => `<button class="nb" data-n="${n}" aria-label="${n}"><b>${n}</b><i>${'•'.repeat(n)}</i></button>`).join('');
  },
  hintAnswer() {
    const btn = this.cov.querySelector(`.nb[data-n="${this.amount}"]`);
    if (btn) { btn.classList.add('hint'); setTimeout(() => btn.classList.remove('hint'), 2800); }
  },
  showCount(ctx) {
    this.state = 'count'; this.idle = 0; this.askMiss = 0;
    const box = this.cov.querySelector('.gc-stars');
    box.innerHTML = ''; box.classList.toggle('many', this.amount > 5);
    for (let i = 0; i < this.amount; i++) { const b = document.createElement('b'); b.style.backgroundImage = `url(${this.starURL})`; box.appendChild(b); }
    this.dealNums(); this.cov.classList.add('on');
    ctx.Narrator.play('geiger_count', { prio: 5 });
  },
  answer(n) {
    if (!this.active || this.state !== 'count') return;
    const ctx = this.ctx, el = this.cov.querySelector(`.nb[data-n="${n}"]`);
    this.idle = 0; ctx.Sfx.click();
    if (el) { el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 280); }
    if (n !== this.amount) {
      this.misses++; this.askMiss++; ctx.Sfx.tone(180, .3, { g: .12, type: 'sine', slide: .7 });
      if (el) { el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 500); }
      ctx.Narrator.play('geiger_oops', { prio: 5 });
      if (this.askMiss >= 2) this.hintAnswer();
      return;
    }
    this.state = 'done'; ctx.Sfx.chime();
    if (this.askMiss >= 2) this.skill = Math.max(0, this.skill - 1); else if (this.askMiss === 0) this.skill = Math.min(2, this.skill + 1);
    ctx.Narrator.play(praise(this.found), { prio: 5 });
    ctx.points.add('geiger_r' + (this.found + 1), 5, null, { icon: 'star', color: '#f2c318' });
    this.found++; this.el.querySelectorAll('.gc-found b')[this.found - 1].classList.add('got');
    const tok = this.token, win = this.found >= ROUNDS;
    if (win) return this.win(tok);
    clearTimeout(this._endT);
    this._endT = setTimeout(() => {
      if (!this.active || tok !== this.token) return;
      this.crate.visible = false; this.cov.classList.remove('on');
      ctx.Narrator.play('geiger_found', { prio: 4 });
      this.hide(ctx);
    }, 2200);
  },
  win(tok) {
    const ctx = this.ctx; this.state = 'win'; this.busy = true;
    const first = ctx.points.add('geiger_win', 15, null, { icon: 'geiger', color: '#9fdc6a' });
    if (!first) ctx.points.add('geiger_win_' + Date.now(), 5, null, { icon: 'geiger', color: '#9fdc6a' });
    ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write(); if (ctx.ranks) ctx.ranks.mission('geiger');
    ctx.Narrator.play('geiger_win', { prio: 6 }); ctx.Sfx.win(); ctx.ui.celebrate();
    clearTimeout(this._endT);
    this._endT = setTimeout(() => {
      if (!this.active || tok !== this.token) return;
      this.crate.visible = false; this.cov.classList.remove('on'); this.stop(ctx, false);
    }, 7000);
  },
  stop(ctx, early) {
    if (!this.active) return; this.active = false; this.busy = false; this.token++; this.state = 'off'; clearTimeout(this._endT);
    this.crate.visible = false; this.marker.visible = true; this.cov.classList.remove('on');
    this.el.classList.remove('on'); ctx.ui.clearAction(); ctx.ui.setExit(null); ctx.voice && ctx.voice.listen(null);
    for (const h of this.holes) ctx.scene.remove(h); this.holes.length = 0;
    if (early) ctx.Narrator.play('geiger_bye', { prio: 6 });
    ctx.gameEnded(this);
  },
  update(dt, ctx) {
    this.marker.update(dt);
    if (this.crate.visible) { this.rise = Math.min(1, this.rise + dt * .9); const e = 1 - Math.pow(1 - this.rise, 3); this.crate.position.y = heightAt(this.crate.position.x, this.crate.position.z) - .7 + e * 1.05; this.crate.rotation.y += dt * .6; this.glow.material.opacity = .6 + .4 * Math.sin(this.t * 6); }
    if (!this.active) return;
    this.t += dt;
    const h = ctx.hero.pos, d = Math.hypot(h.x - this.target.x, h.z - this.target.y);
    if (Math.hypot(h.x - AREA.x, h.z - AREA.z) > 32) return this.stop(ctx, true);
    const lvl = this.busy || this.state === 'count' || this.state === 'win' || this.state === 'done' ? 0 : Math.exp(-d / 2.8);
    this.level += (lvl - this.level) * (1 - Math.exp(-dt * 6));
    const rate = lvl > 0 ? .7 + 28 * this.level : 0;
    this.acc -= dt; let k = 0; if (rate > 0) while (this.acc <= 0 && k++ < 4) { ctx.Sfx.click(); this.acc += -Math.log(1 - Math.random()) / rate; } if (this.acc < 0) this.acc = 0;
    this.el.querySelector('.gc-needle').style.transform = `rotate(${-60 + this.level * 120 + (Math.random() - .5) * 6 * this.level}deg)`;
    const n = Math.round(this.level * 8); this.el.querySelectorAll('.gc-leds i').forEach((l, i) => l.classList.toggle('lit', i < n));
    ctx.ui.pulseAction(this.state === 'hunt' && d < DIG_R && !this.busy);
    if (this.state === 'count') {
      this.idle += dt;
      if (this.idle > HINT_T && !ctx.Narrator.busy()) {
        this.idle = 0; ctx.Narrator.play('geiger_count', { prio: 4 }); this.hintAnswer();
      }
    } else if (this.state === 'hunt') {
      this.idle += dt;
      if (this.idle > 45 && !ctx.Narrator.busy()) { ctx.Narrator.play('geiger_hint', { prio: 2 }); this.idle = 15; }
    }
  },
};
