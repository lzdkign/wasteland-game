// BUNKER BUTTONS (working): the old bunker door is locked by a button panel. Simon-style memory game for kids who
// can't read: 4 big buttons (red star, blue circle, yellow triangle, green heart), each with its own sound. The panel
// plays a light-and-sound pattern; the child copies it. 5 rounds (2,3,4,4,5 presses). Mistakes are gentle: "watch again".
// Win -> the bunker door opens, celebration, points into the star counter. After that the door stays open and
// leads down into the old meltdown lab (games/lab.js): a wide walk-in zone, a door button, or a tap on the door.
import * as THREE from 'three';
import { beacon } from './marker.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { HINT_T } from './easy.js';
import { BunkerLab } from './lab.js';

const pos = { x: -48, z: -28 };
const BTN = [
  { id: 'star', icon: 'star', col: '#d8392c', hex: 0xd8392c, face: '#ffd23a', f: 392 },
  { id: 'ring', icon: 'ring', col: '#2f78d8', hex: 0x2f78d8, face: '#8fd8ff', f: 494 },
  { id: 'triangle', icon: 'triangle', col: '#e8b81c', hex: 0xe8b81c, face: '#fff2a8', f: 587 },
  { id: 'heart', icon: 'heart', col: '#2fa84a', hex: 0x2fa84a, face: '#b8ffb0', f: 784 },
];
const LENGTHS = [2, 2, 3, 3];
const sleep = ms => new Promise(r => setTimeout(r, ms));

// grimy steel plate drawn once for the panel background
function plateURL() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#5d625f'); g.addColorStop(.5, '#4a4f4c'); g.addColorStop(1, '#3a3e3b'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${R() * .06})`; c.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 3); }
  for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(220,220,210,${.04 + R() * .08})`; c.lineWidth = 1; const x = R() * 512, y = R() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 120, y + (R() - .5) * 30); c.stroke(); }
  for (let i = 0; i < 26; i++) { const x = R() * 512, y = R() * 512, r = 6 + R() * 34, gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(130,62,24,${.35 + R() * .3})`); gr.addColorStop(1, 'rgba(110,50,20,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  for (let i = 0; i < 18; i++) { c.strokeStyle = `rgba(110,55,25,${.2 + R() * .25})`; c.lineWidth = 1 + R() * 2; const x = R() * 512; c.beginPath(); c.moveTo(x, R() * 200); c.lineTo(x + (R() - .5) * 8, 260 + R() * 250); c.stroke(); }
  return cv.toDataURL('image/jpeg', .85);
}

export default {
  id: 'bunker', icon: 'bunker', color: '#5aa0e8', pos, narr: 'game_bunker', radius: 3.4,
  build(ctx) {
    const { scene } = ctx; this.ctx = ctx;
    this.marker = beacon(scene, pos.x, pos.z, 'bunker', this.color);
    // the bunker: concrete block half sunk in the ground, steel door, the real panel beside it
    const x = pos.x - 3, z = pos.z - 3, y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y - .6, z); g.rotation.y = .5; scene.add(g); this.g = g;
    const body = new THREE.Mesh(new THREE.BoxGeometry(5, 2.8, 4), M.concrete(0x9d998f)); body.position.y = 1.2; body.castShadow = body.receiveShadow = true; g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, .3, 4.4), M.concrete(0x8a867c)); roof.position.y = 2.7; roof.castShadow = true; g.add(roof);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2), new THREE.MeshBasicMaterial({ color: 0x1a140c })); hole.position.set(0, 1.3, 2.01); g.add(hole);
    const warm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), M.emissive(0xffb45a, 0)); warm.position.set(0, 1.25, 2.012); g.add(warm); this.warm = warm.material = warm.material.clone();
    this.door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, .15), M.rust(0x9a8a70)); this.door.position.set(0, 1.3, 2.08); this.door.castShadow = true; g.add(this.door);
    for (let i = 0; i < 3; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, .08, .05), M.rust(0x7a6a58)); bar.position.set(0, -.6 + i * .6, .1); this.door.add(bar); }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .12), M.paint(0x2e322f, .5, .4)); panel.position.set(1.7, 1.5, 2.06); g.add(panel);
    this.btn3d = BTN.map((b, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .07), new THREE.MeshStandardMaterial({ color: b.hex, emissive: b.hex, emissiveIntensity: .25, roughness: .35 })); m.position.set(1.7 + (i % 2 ? .19 : -.19), 1.5 + (i < 2 ? .19 : -.19), 2.14); g.add(m); return m; });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff3322, emissiveIntensity: 1.5 })); lamp.position.set(1.7, 2.08, 2.1); g.add(lamp); this.lamp = lamp.material;
    world.addBox(x, z, 2.6, 2.1, .5);
    // world position of the doorway (group is rotated)
    const ry = .5; this.c0 = { x, z, ry }; this.doorWorld = { x: x + Math.sin(ry) * 2.25, z: z + Math.cos(ry) * 2.25 };
    this.lab = BunkerLab; BunkerLab.build(ctx); this.armed = true;
    if (ctx.save.bunkerOpen) { this.opening = 1; this.door.position.x = -1.5; this.warm.emissiveIntensity = 1.6; this.lamp.emissive.setHex(0x33ff55); }
    // the panel overlay (big touch buttons)
    const ov = this.ov = document.createElement('div'); ov.id = 'bunkerov';
    ov.innerHTML = `<div class="bk-panel"><div class="bk-top"><div class="bk-lamps">${'<i></i>'.repeat(LENGTHS.length)}</div><div class="bk-grille"><span></span><b class="w1"></b><b class="w2"></b><b class="w3"></b></div><div class="bk-bulb"></div></div>
      <div class="bk-grid">${BTN.map(b => `<button class="bk-btn" data-id="${b.id}" aria-label="${b.id}" style="--c:${b.col};--f:${b.face}"><img src="${iconURL(b.icon, { col: b.face, size: 160 })}" alt=""></button>`).join('')}</div>
      <i class="bolt b1"></i><i class="bolt b2"></i><i class="bolt b3"></i><i class="bolt b4"></i></div>`;
    document.body.appendChild(ov);
    ov.querySelector('.bk-panel').style.backgroundImage = `url(${plateURL()})`;
    this.els = [...ov.querySelectorAll('.bk-btn')];
    this.els.forEach((el, i) => el.addEventListener('pointerdown', e => { e.preventDefault(); this.press(i); }));
  },
  // door helpers (bunker-local coords: +z is out of the door, wall face at z = 2.1)
  local(p) { const c = this.c0, dx = p.x - c.x, dz = p.z - c.z, co = Math.cos(c.ry), si = Math.sin(c.ry); return { lx: dx * co - dz * si, lz: dx * si + dz * co }; },
  toWorld(lx, lz) { const c = this.c0, co = Math.cos(c.ry), si = Math.sin(c.ry); return { x: c.x + lx * co + lz * si, z: c.z - lx * si + lz * co }; },
  isOpen() { return !!(this.ctx && this.ctx.save && this.ctx.save.bunkerOpen) || this.opening >= 1; },
  inDoorZone(p) { const l = this.local(p); return Math.abs(l.lx) < 1.6 && l.lz > 1.9 && l.lz < 3.7; },
  exitSpot() { return this.toWorld(0, 4.6); },
  narrFor() { return this.isOpen() ? 'lab_door' : 'game_bunker'; },
  action(ctx) { return this.isOpen() && !this.active ? { icon: 'door', color: '#7fe36a', onTap: () => this.walkIn() } : null; },
  walkIn() {
    const ctx = this.ctx; if (!this.isOpen() || this.lab.inside || ctx.realm !== 'world' || this.active) return false;
    const f = this.toWorld(0, 2.55); this.armed = true;
    ctx.walkTo(f.x, f.z, () => { if (!this.lab.inside && ctx.realm === 'world') this.lab.goIn(false); }, { r: .5, max: 10 });
    return true;
  },
  tryTap(sx, sy, camera, maxPx = 120) {
    const ctx = this.ctx; if (!this.isOpen() || ctx.realm !== 'world' || this.active || this.lab.inside) return false;
    const p = ctx.hero.pos, dw = this.doorWorld; if (Math.hypot(p.x - dw.x, p.z - dw.z) > 22) return false;
    const v = new THREE.Vector3(dw.x, heightAt(dw.x, dw.z) + .7, dw.z).project(camera); if (v.z > 1) return false;
    const px = (v.x * .5 + .5) * innerWidth, py = (-v.y * .5 + .5) * innerHeight;
    if (Math.hypot(sx - px, sy - py) > maxPx) return false;
    return this.walkIn();
  },
  start(ctx) {
    this.active = true; this.round = 0; this.seq = []; this.input = []; this.state = 'intro'; this.misses = 0; this.idle = 0; this.token = (this.token || 0) + 1;
    this.marker.visible = false; this.ov.classList.add('on'); this.ov.querySelectorAll('.bk-lamps i').forEach(l => l.classList.remove('on')); this.setBulb('red');
    ctx.ui.clearAction(); ctx.ui.setExit(() => this.stop(ctx, true));
    this.plays = (this.plays || 0) + 1;
    ctx.Narrator.play(this.plays > 1 || ctx.points.has('bunker_win') ? 'bunker_again' : 'bunker_intro', { prio: 5 });
    this.flow(this.token);
    return true;
  },
  // wait for the narrator (so the pattern isn't played over the voice), then show the round's pattern
  async waitVoice(tok, max = 16000) { const t0 = performance.now(); await sleep(400); while (this.ctx.Narrator.busy() && performance.now() - t0 < max) { await sleep(120); if (tok !== this.token) return; } },
  async flow(tok) {
    await this.waitVoice(tok); if (tok !== this.token) return;
    this.next(tok);
  },
  next(tok) { // new round: one longer pattern
    const n = LENGTHS[this.round]; while (this.seq.length < n) { let k; do { k = Math.floor(Math.random() * 4); } while (this.seq.length >= 2 && k === this.seq[this.seq.length - 1] && k === this.seq[this.seq.length - 2]); this.seq.push(k); }
    this.misses = 0; this.show(tok);
  },
  async show(tok) {
    this.state = 'show'; this.input = []; this.setBulb('red'); this.ov.classList.add('watch');
    const on = this.misses >= 2 ? 1100 : 900, off = this.misses >= 2 ? 550 : 450;
    await sleep(500);
    for (const k of this.seq) { if (tok !== this.token) return; this.light(k, on); await sleep(on + off); }
    if (tok !== this.token) return;
    this.ov.classList.remove('watch'); this.state = 'input'; this.idle = 0; this.setBulb('green'); this.ctx.Sfx.pop();
    if (this.misses >= 2) this.hintNext();
    if (this.round === 0 && this.misses === 0) this.ctx.Narrator.play('bunker_turn', { prio: 4 });
  },
  light(k, ms) {
    const el = this.els[k], b = BTN[k]; el.classList.add('lit'); this.btn3d[k].material.emissiveIntensity = 2.2;
    this.ctx.Sfx.tone(b.f, ms / 1000 * .9, { g: .2, type: 'triangle' }); this.ctx.Sfx.tone(b.f * 2, ms / 1000 * .5, { g: .04 });
    setTimeout(() => { el.classList.remove('lit'); this.btn3d[k].material.emissiveIntensity = .25; }, ms);
  },
  setBulb(c) { this.ov.querySelector('.bk-bulb').dataset.c = c; },
  press(k) {
    if (!this.active || this.state !== 'input') return;
    this.idle = 0; const tok = this.token; this.light(k, 280); this.ctx.Sfx.click();
    const want = this.seq[this.input.length];
    if (k !== want) { // gentle mistake: show it again (slower after two misses)
      this.state = 'oops'; this.misses++; this.ctx.Sfx.tone(180, .35, { g: .12, type: 'sine', slide: .7 }); this.els[k].classList.add('nope'); setTimeout(() => this.els[k].classList.remove('nope'), 500);
      this.ctx.Narrator.play('bunker_oops', { prio: 5 }); (async () => { await this.waitVoice(tok, 6000); if (tok === this.token) this.show(tok); })();
      return;
    }
    this.input.push(k);
    if (this.input.length < this.seq.length) return;
    // round complete
    this.state = 'done'; const r = this.round; this.ov.querySelectorAll('.bk-lamps i')[r].classList.add('on'); this.ctx.Sfx.chime();
    this.ctx.points.add('bunker_r' + (r + 1), 5, null, { icon: 'bunker', color: '#5aa0e8' });
    this.round++;
    if (this.round >= LENGTHS.length) return this.win(tok);
    this.ctx.Narrator.play(['bunker_good1', 'bunker_good2', 'bunker_good3', 'bunker_good2'][r], { prio: 5 });
    (async () => { await this.waitVoice(tok, 6000); if (tok === this.token) this.next(tok); })();
  },
  async win(tok) {
    const ctx = this.ctx; this.state = 'win'; this.setBulb('green');
    const first = ctx.points.add('bunker_win', 30, null, { icon: 'bunker', color: '#5aa0e8' });
    if (!first) ctx.points.add('bunker_win_' + Date.now(), 10, null, { icon: 'bunker', color: '#5aa0e8' });
    ctx.Narrator.play('bunker_win', { prio: 6 }); ctx.Sfx.win(); ctx.ui.celebrate(); ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.bunkerOpen = true; ctx.save.write(); if (ctx.ranks) ctx.ranks.mission('bunker');
    for (let i = 0; i < 8; i++) { this.light(i % 4, 160); await sleep(180); }
    await sleep(900); if (tok !== this.token) return;
    this.ov.classList.remove('on'); this.opening = 0.001; ctx.Sfx.whir(); ctx.Sfx.thud();
    await sleep(6500); if (tok !== this.token) return;
    this.stop(ctx, false);
  },
  stop(ctx, early) {
    if (!this.active) return; this.active = false; this.token++; this.state = 'off';
    this.ov.classList.remove('on', 'watch'); this.marker.visible = true; ctx.ui.setExit(null);
    this.els.forEach(e => e.classList.remove('lit')); this.btn3d.forEach(m => m.material.emissiveIntensity = .25);
    if (early) ctx.Narrator.play('bunker_bye', { prio: 6 });
    ctx.gameEnded(this);
  },
  update(dt, ctx) {
    this.marker.update(dt);
    // door slides sideways after a win and STAYS open (saved); warm light inside
    const stayOpen = !!(this.ctx && this.ctx.save && this.ctx.save.bunkerOpen) || this.opening >= 1;
    if (this.opening) { this.opening = Math.min(1, this.opening + dt * .45); const e = 1 - Math.pow(1 - this.opening, 3); this.door.position.x = -e * 1.5; this.warm.emissiveIntensity = e * 1.6; this.lamp.emissive.setHex(0x33ff55); }
    else if (stayOpen) { this.door.position.x = -1.5; this.warm.emissiveIntensity = 1.6; this.lamp.emissive.setHex(0x33ff55); this.opening = 1; }
    else if (this.closing) { this.closing = Math.max(0, this.closing - dt * .3); this.door.position.x = -this.closing * 1.5; this.warm.emissiveIntensity = this.closing * 1.6; if (!this.closing) this.lamp.emissive.setHex(0xff3322); }
    // walk in when the door is open: a wide zone in front of the doorway (re-arms once you step out of it)
    if (stayOpen && this.lab && !this.lab.inside && ctx.realm === 'world' && !this.active && ctx.started) {
      const inZone = this.inDoorZone(ctx.hero.pos);
      if (inZone && this.armed) { this.armed = false; ctx.autoWalk = null; this.lab.goIn(false); }
      else if (!inZone) this.armed = true;
    }
    if (this.lab) this.lab.update(dt, ctx);
    if (!this.active) { if (!this.opening) { const k = Math.floor(performance.now() / 700) % 4; this.btn3d.forEach((m, i) => m.material.emissiveIntensity = i === k ? 1.6 : .25); } return; }
    if (Math.hypot(ctx.hero.pos.x - pos.x, ctx.hero.pos.z - pos.z) > 25) return this.stop(ctx, true);
    if (this.state === 'input') { this.idle += dt; if (this.idle > HINT_T) { this.idle = 0; ctx.Narrator.play('bunker_hint', { prio: 4 }); this.hintNext(); const tok = this.token; this.state = 'oops'; (async () => { await this.waitVoice(tok, 5000); if (tok === this.token) this.show(tok); })(); } }
  },
};
