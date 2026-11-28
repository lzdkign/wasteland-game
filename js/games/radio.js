// RADIO TOWER ECHO: at the old lattice tower, kids tune a vintage radio (higher/lower) until an
// word comes through clearly, then tap the first letter of the word you hear (cow, owl, dog, frog — concept 754b).
// No reading needed. Wrong guesses and off-tune turns are forgiven. First win counts as a rank mission.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { beacon } from './marker.js';
import { prop } from '../build.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { HINT_T, threeLetters, praise } from './easy.js';

const pos = { x: 36, z: -30 };
const ANIMALS = [
  { id: 'cow', letter: 'C', col: '#e8c35a' },
  { id: 'owl', letter: 'O', col: '#f0d878' },
  { id: 'dog', letter: 'D', col: '#f4d21b' },
  { id: 'frog', letter: 'F', col: '#b8e05a' },
];
const LETTERS = ['C', 'O', 'D', 'F', 'P', 'S'];
const STEPS = 5, ROUNDS = 3, sleep = ms => new Promise(r => setTimeout(r, ms));

function rustURL() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#6a5a48'); g.addColorStop(.5, '#4a3e32'); g.addColorStop(1, '#3a3028'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  let s = 17; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) { c.fillStyle = `rgba(${80 + R() * 80},${40 + R() * 40},${20 + R() * 20},${.08 + R() * .2})`; c.beginPath(); c.ellipse(R() * 512, R() * 512, 8 + R() * 40, 4 + R() * 18, R() * 4, 0, 7); c.fill(); }
  for (let i = 0; i < 18; i++) { c.strokeStyle = `rgba(20,16,12,${.12 + R() * .2})`; c.lineWidth = 1 + R() * 3; const y = R() * 512; c.beginPath(); c.moveTo(0, y); c.lineTo(512, y + (R() - .5) * 10); c.stroke(); }
  return cv.toDataURL('image/jpeg', .85);
}

export default {
  id: 'radio', icon: 'radio', color: '#b48cf0', pos, narr: 'game_radio', radius: 3.6,
  build(ctx) {
    const { scene } = ctx; this.ctx = ctx;
    this.marker = beacon(scene, pos.x, pos.z, 'radio', this.color);
    // keep the existing lattice tower + crate radio (concept 754b)
    const x = pos.x + 3.5, z = pos.z - 3, y = heightAt(x, z), H = 16, parts = [];
    const bar = (a, b, r = .05) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, d.length(), 5); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate(a.x, a.y, a.z); parts.push(g); };
    const leg = (i, h) => { const s = 1.6 * (1 - h / H * .75), a = i * Math.PI / 2 + Math.PI / 4; return new THREE.Vector3(Math.cos(a) * s, h, Math.sin(a) * s); };
    for (let i = 0; i < 4; i++) { bar(leg(i, 0), leg(i, H), .07); for (let h = 0; h < H; h += 2) { bar(leg(i, h), leg((i + 1) % 4, h + 2), .03); bar(leg((i + 1) % 4, h), leg(i, h + 2), .03); } }
    const tower = new THREE.Mesh(mergeGeometries(parts), M.rust(0xc0a090)); tower.position.set(x, y - .1, z); tower.rotation.z = .06; tower.castShadow = true; scene.add(tower);
    const lamp = this.lamp = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), M.emissive(0xff2a1a, 2)); lamp.position.set(x + 1, y + H + .1, z); scene.add(lamp);
    world.addCircle(x, z, 1.8);
    prop(scene, 'wooden_crate_02', pos.x + 1.5, pos.z - .5, { collide: .5 });
    prop(scene, 'vintage_radio_transceiver', pos.x + 1.5, pos.z - .5, { y: .6, ry: 2.5 });
    // picture overlay: rusty radio face, tune arrows, first-letter cards
    const ov = this.ov = document.createElement('div'); ov.id = 'radioov';
    ov.innerHTML = `<div class="rd-panel">
      <div class="rd-pips">${'<i></i>'.repeat(ROUNDS)}</div>
      <div class="rd-radio">
        <button class="rd-listen" aria-label="Listen"><img src="${iconURL('speaker', { col: '#f4d21b', size: 160 })}" alt=""></button>
        <b class="wave w1"></b><b class="wave w2"></b><b class="wave w3"></b>
      </div>
      <div class="rd-tune">
        <button class="rd-dir rd-down" aria-label="Lower"><img src="${iconURL('tunedn', { col: '#161616', bg: '#f4d21b', size: 160 })}" alt=""></button>
        <div class="rd-dial"><i class="rd-knob"></i></div>
        <button class="rd-dir rd-up" aria-label="Higher"><img src="${iconURL('tuneup', { col: '#161616', bg: '#f4d21b', size: 160 })}" alt=""></button>
      </div>
      <div class="rd-dots">${'<i></i>'.repeat(STEPS)}</div>
      <div class="rd-pic on"><img alt=""></div>
      <div class="rd-grid"></div>
    </div>`;
    document.body.appendChild(ov);
    ov.querySelector('.rd-panel').style.backgroundImage = `url(${rustURL()})`;
    this.knob = ov.querySelector('.rd-knob');
    this.dots = [...ov.querySelectorAll('.rd-dots i')];
    this.pips = [...ov.querySelectorAll('.rd-pips i')];
    this.grid = ov.querySelector('.rd-grid'); this.picImg = ov.querySelector('.rd-pic img');
    ov.querySelector('.rd-down').addEventListener('pointerdown', e => { e.preventDefault(); this.tune(-1); });
    ov.querySelector('.rd-up').addEventListener('pointerdown', e => { e.preventDefault(); this.tune(1); });
    ov.querySelector('.rd-listen').addEventListener('pointerdown', e => { e.preventDefault(); this.listen(); });
    this.grid.addEventListener('pointerdown', e => { const b = e.target.closest('.let-btn'); if (!b) return; e.preventDefault(); this.guess(b.dataset.letter); });
  },
  start(ctx) {
    this.active = true; this.round = 0; this.used = []; this.state = 'intro'; this.misses = 0; this.idle = 0; this.token = (this.token || 0) + 1; this.want = -1; this.wantLetter = ''; this.station = 0; this.target = 0; this.locked = false; this.won = false;
    this.marker.visible = false; this.ov.classList.add('on', 'tune'); this.ov.classList.remove('locked', 'win'); this.ov.querySelector('.rd-pic').classList.add('on'); this.askMiss = 0;
    this.pips.forEach(p => p.classList.remove('on')); this.btns && this.btns.forEach(b => b.classList.remove('lit', 'nope', 'hint'));
    ctx.ui.clearAction(); ctx.ui.setExit(() => this.stop(ctx, true));
    this.plays = (this.plays || 0) + 1;
    ctx.Narrator.play(this.plays > 1 || ctx.points.has('radio_win') ? 'radio_again' : 'radio_intro', { prio: 5 });
    this.flow(this.token);
    return true;
  },
  async waitVoice(tok, max = 16000) { const t0 = performance.now(); await sleep(300); while (this.ctx.Narrator.busy() && performance.now() - t0 < max) { await sleep(120); if (tok !== this.token) return; } },
  async flow(tok) { await this.waitVoice(tok); if (tok !== this.token) return; this.next(tok); },
  next(tok) {
    let k; do { k = Math.floor(Math.random() * ANIMALS.length); } while (this.used.length && this.used[this.used.length - 1] === k && ANIMALS.length > 1);
    this.used.push(k); this.want = k; this.wantLetter = ANIMALS[k].letter; this.locked = false; this.askMiss = 0;
    const a = ANIMALS[k];
    this.picImg.src = iconURL(a.id, { col: a.col, size: 200 }); this.ov.querySelector('.rd-pic').classList.add('on');
    this.dealLetters(this.wantLetter);
    this.target = Math.floor(Math.random() * STEPS);
    let st; do { st = Math.floor(Math.random() * STEPS); } while (st === this.target);
    this.station = st;
    this.askTune(tok);
  },
  paint() {
    const a = this.station / (STEPS - 1); this.knob.style.transform = `rotate(${-120 + a * 240}deg)`;
    this.dots.forEach((d, i) => d.classList.toggle('on', i === this.station));
    this.dots.forEach((d, i) => d.classList.toggle('goal', this.hinted && i === this.target && !this.locked));
    this.ov.classList.toggle('tune', !this.locked && this.state !== 'win' && this.state !== 'off');
    this.ov.classList.toggle('locked', this.locked && this.state !== 'win');
    const dist = Math.abs(this.station - this.target);
    if (this.active && this.state === 'tune') this.ctx.Sfx.static(true, .05 + dist * .05);
    else this.ctx.Sfx.static(false);
  },
  hear() {
    const a = ANIMALS[this.want]; if (!a) return;
    if (this.locked || this.station === this.target) { this.ctx.Sfx.static(false); this.ctx.Sfx.animal(a.id); }
    else { this.ctx.Sfx.static(true, .05 + Math.abs(this.station - this.target) * .05); this.ctx.Sfx.animal(a.id); }
    this.ov.classList.add('play'); clearTimeout(this._playT); this._playT = setTimeout(() => this.ov.classList.remove('play'), 900);
  },
  listen() { if (!this.active || this.state === 'intro' || this.state === 'win' || this.state === 'off') return; this.idle = 0; this.ctx.Sfx.click(); this.hear(); },
  dealLetters(want) {
    const letters = threeLetters(want, 'CODFPSBM');
    this.grid.innerHTML = letters.map(L => `<button class="let-btn" data-letter="${L}" aria-label="${L}">${L}</button>`).join('');
    this.btns = [...this.grid.querySelectorAll('.let-btn')];
  },
  hintAnswer() {
    const btn = this.grid.querySelector(`.let-btn[data-letter="${this.wantLetter}"]`);
    if (btn) { btn.classList.add('hint'); setTimeout(() => btn.classList.remove('hint'), 2800); }
  },
  askTune(tok) {
    this.state = 'tune'; this.idle = 0; this.beat = 0; this.hinted = false; this.paint();
    this.btns && this.btns.forEach(b => b.classList.remove('lit', 'nope', 'hint')); this.ov.querySelector('.rd-pic').classList.add('on');
    this.ctx.Narrator.play('radio_tune', { prio: 5 });
    this.hear();
  },
  tune(dir) {
    if (!this.active || this.state !== 'tune' || this.locked) return;
    this.idle = 0; this.ctx.Sfx.click();
    const next = Math.max(0, Math.min(STEPS - 1, this.station + dir));
    if (next === this.station) { this.ctx.Sfx.tone(180, .12, { g: .08, type: 'square' }); return; }
    this.station = next; this.paint(); this.hear();
    if (this.station === this.target) this.lock(this.token);
  },
  async lock(tok) {
    this.locked = true; this.state = 'guess'; this.idle = 0; this.paint();
    const a = ANIMALS[this.want];
    this.picImg.src = iconURL(a.id, { col: a.col, size: 200 }); this.ov.querySelector('.rd-pic').classList.add('on');
    this.ctx.Sfx.chime(); this.ctx.Sfx.static(false); this.hear();
    const first = this.round === 0 && this.misses === 0;
    this.ctx.Narrator.play(first ? 'radio_clear' : 'radio_which', { prio: 5 });
    await this.waitVoice(tok, 6000); if (tok !== this.token) return;
    this.ctx.Narrator.play('radio_w_' + a.id, { prio: 5 });
  },
  guess(L) {
    if (!this.active) return;
    this.idle = 0; const tok = this.token; this.ctx.Sfx.click();
    const el = this.ov.querySelector(`.let-btn[data-letter="${L}"]`);
    if (el) { el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 280); }
    if (!this.locked) {
      this.ctx.Narrator.play('radio_tune', { prio: 5 });
      if (this.station !== this.target) { const dir = this.target > this.station ? 1 : -1; this.ov.querySelector(dir > 0 ? '.rd-up' : '.rd-down').classList.add('hint'); setTimeout(() => this.ov.querySelectorAll('.rd-dir').forEach(b => b.classList.remove('hint')), 1800); }
      return;
    }
    if (this.state !== 'guess') return;
    if (L !== this.wantLetter) {
      this.state = 'oops'; this.misses++; this.askMiss++; this.ctx.Sfx.tone(180, .3, { g: .12, type: 'sine', slide: .7 });
      if (el) { el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 500); }
      this.ctx.Narrator.play('radio_oops', { prio: 5 }); this.hear();
      if (this.askMiss >= 2) this.hintAnswer();
      (async () => { await this.waitVoice(tok, 6000); if (tok === this.token) { this.state = 'guess'; this.idle = 0; this.ctx.Narrator.play('radio_w_' + ANIMALS[this.want].id, { prio: 4 }); } })();
      return;
    }
    this.state = 'done'; this.ctx.Sfx.chime();
    this.pips[this.round].classList.add('on');
    const a = ANIMALS[this.want];
    this.ctx.points.add('radio_r' + (this.round + 1), 10, null, { icon: a.id, color: a.col });
    this.round++;
    if (this.round >= ROUNDS) return this.win(tok);
    this.ctx.Narrator.play(praise(this.round - 1), { prio: 5 });
    (async () => { await this.waitVoice(tok, 6000); if (tok === this.token) this.next(tok); })();
  },
  async win(tok) {
    const ctx = this.ctx; this.state = 'win'; this.won = true; this.ov.classList.add('win'); this.ov.classList.remove('tune', 'locked');
    ctx.Sfx.static(false);
    const first = ctx.points.add('radio_win', 20, null, { icon: 'radio', color: '#b48cf0' });
    if (!first) ctx.points.add('radio_win_' + Date.now(), 10, null, { icon: 'radio', color: '#b48cf0' });
    if (ctx.ranks) ctx.ranks.mission('radio');
    ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write();
    await this.waitVoice(tok, 5000); if (tok !== this.token) return;
    ctx.Narrator.play('radio_win', { prio: 6 }); ctx.Sfx.win(); ctx.ui.celebrate();
    await sleep(6500); if (tok !== this.token) return;
    this.stop(ctx, false);
  },
  stop(ctx, early) {
    if (!this.active) return; this.active = false; this.token++; this.state = 'off';
    this.ov.classList.remove('on', 'tune', 'locked', 'win', 'play'); this.marker.visible = true; ctx.ui.setExit(null);
    this.btns && this.btns.forEach(b => b.classList.remove('lit', 'nope', 'hint')); this.ov.querySelectorAll('.rd-dir').forEach(b => b.classList.remove('hint'));
    ctx.Sfx.static(false);
    if (early) ctx.Narrator.play('radio_bye', { prio: 6 });
    ctx.gameEnded(this);
  },
  update(dt, ctx) {
    this.marker.update(dt); const t = (this.t = (this.t || 0) + dt);
    if (this.lamp) this.lamp.visible = this.won ? true : Math.sin(t * 3) > 0;
    if (!this.active) return;
    if (Math.hypot(ctx.hero.pos.x - pos.x, ctx.hero.pos.z - pos.z) > 22) return this.stop(ctx, true);
    if (this.state === 'tune' || this.state === 'guess') {
      this.idle += dt; this.beat = (this.beat || 0) + dt;
      if (this.state === 'tune' && !this.locked && this.beat > 2.4) { this.beat = 0; this.hear(); }
    }
    if ((this.state === 'tune' || this.state === 'guess') && this.idle > HINT_T) {
      this.idle = 0; ctx.Narrator.play('radio_hint', { prio: 4 }); this.hinted = true; this.paint();
      if (this.state === 'tune' && this.station !== this.target) {
        const dir = this.target > this.station ? 1 : -1;
        const btn = this.ov.querySelector(dir > 0 ? '.rd-up' : '.rd-down');
        btn.classList.add('hint'); setTimeout(() => btn.classList.remove('hint'), 2500);
      }
      if (this.state === 'guess') { const btn = this.ov.querySelector(`.let-btn[data-letter="${this.wantLetter}"]`); if (btn) { btn.classList.add('hint'); setTimeout(() => btn.classList.remove('hint'), 2500); } this.hear(); this.ctx.Narrator.play('radio_w_' + ANIMALS[this.want].id, { prio: 4 }); }
    }
  },
};
