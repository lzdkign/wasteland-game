// SCAVENGER HUNT — find 7 lost things hidden around the zones. Audio-first: picture checklist, spoken intro/finds,
// a light-bulb hint button with progressive hints (vague -> specific + beeps -> arrow on the ground), automatic
// hints when the explorer seems stuck, progress saved in localStorage, restart from the hunt list.
import * as THREE from 'three';
import { M } from '../materials.js';
import { heightAt, RINGS, world, ringAt, inRing } from '../world.js';
import { iconURL } from '../icons.js';
import { HUNT_TIPS } from '../data.js';
import { pictoSign } from '../build.js';
import { bindPress } from '../ui.js';

const $ = s => document.querySelector(s);
const img = (name, o) => `<img src="${iconURL(name, o)}" alt="">`;
// Where things hide. Deeper rings need better suits (the zone gates already enforce that).
export const ITEMS = [
  { id: 'teddy', color: '#c8894e', x: -17.5, z: 95.5 },     // open land: behind the medic tent
  { id: 'flashlight', color: '#f2c318', x: 25, z: 101 },     // open land: by the ruin behind camp
  { id: 'truck', color: '#e0493a', x: -73, z: 87 },          // open land: next to Firefly Meadow
  { id: 'canteen', color: '#7a9a4a', x: -56, z: 24 },        // yellow area C
  { id: 'battery', color: '#3d86d8', x: -78, z: 28 },        // yellow area C
  { id: 'filter', color: '#a3976c', x: 13, z: 2 },           // orange area B
  { id: 'robot', color: '#9fb3c4', x: 73, z: 28 },           // red area A: foot of the chimney
];
const PICK_R = 1.7, AUTO_GAP = 50, START_SIGN = { x: -3.5, z: 83.5 };
const ringOf = ringAt; // the area containing the point (null = open land)
for (const it of ITEMS) { const r = ringOf(it.x, it.z); it.level = r ? r.level : 1; it.zone = r ? r.id : null; }

// ---------- little 3D models (procedural, kid-readable, ~0.4 m, shown 1.4x so they're easy to spot) ----------
function makeItem(id) {
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const S = (r) => new THREE.SphereGeometry(r, 16, 12), C = (r1, r2, h, n = 16) => new THREE.CylinderGeometry(r1, r2, h, n), B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  if (id === 'teddy') {
    const fur = M.wool(0x9a6a3e), light = M.wool(0xd9b98c), dark = M.paint(0x1a1410, .3);
    add(S(.13), fur, 0, .14, 0).scale.set(1, 1.15, .9); add(S(.1), fur, 0, .34, .01); add(S(.04), fur, -.075, .43, 0); add(S(.04), fur, .075, .43, 0);
    add(S(.045), light, 0, .32, .085).scale.set(1, .8, .8); add(S(.015), dark, 0, .335, .125); add(S(.013), dark, -.035, .37, .085); add(S(.013), dark, .035, .37, .085);
    for (const sx of [-1, 1]) { add(S(.05), fur, sx * .13, .19, .03).scale.set(.8, 1.4, .8); add(S(.06), fur, sx * .07, .04, .07).scale.set(.9, .8, 1.3); }
  } else if (id === 'truck') {
    const red = M.paint(0xc43a2c, .45), blk = M.rubber(0x161616), win = M.paint(0xbfd8e0, .1);
    add(B(.42, .06, .2), red, 0, .08, 0); add(B(.14, .14, .19), red, .13, .17, 0); add(B(.02, .07, .15), win, .2, .19, 0); add(B(.25, .07, .19), M.paint(0x8a2a20, .6), -.08, .145, 0);
    for (const [x, z] of [[-.13, .11], [.13, .11], [-.13, -.11], [.13, -.11]]) add(C(.05, .05, .03), blk, x, .05, z, Math.PI / 2);
  } else if (id === 'flashlight') {
    const body = M.paint(0xe2b21a, .4), blk = M.rubber(0x1a1a1a);
    add(C(.035, .035, .26), body, 0, .04, 0, 0, 0, Math.PI / 2); add(C(.055, .036, .07), blk, .16, .04, 0, 0, 0, Math.PI / 2); add(C(.048, .048, .005), M.emissive(0xfff3c0, 2), .196, .04, 0, 0, 0, Math.PI / 2);
    add(B(.04, .015, .03), blk, -.02, .078, 0);
  } else if (id === 'canteen') {
    const can = M.canvas(0x5d6e3a, 2), met = M.metal(0x9a9a92, .4);
    add(C(.13, .13, .07, 24), can, 0, .15, 0, Math.PI / 2); add(C(.03, .03, .05), met, 0, .3, 0); add(new THREE.TorusGeometry(.16, .01, 6, 24, Math.PI * 1.3), M.leather(0x4a3424), 0, .15, 0, 0, 0, -Math.PI * .15);
  } else if (id === 'battery') {
    const b = M.paint(0x2f6fc0, .45), top = M.paint(0x1c1c1c, .5), met = M.metal(0xc8c8c8, .3);
    add(B(.16, .22, .11), b, 0, .11, 0); add(B(.165, .05, .115), top, 0, .2, 0); add(C(.018, .018, .03), met, -.04, .24, 0); add(C(.018, .018, .03), met, .04, .24, 0);
  } else if (id === 'filter') {
    const o = M.paint(0x6f6b4c, .55), met = M.metal(0x8f8a7a, .45), blk = M.rubber(0x1c1c1c);
    add(C(.085, .085, .13, 24), o, 0, .07, 0); add(C(.045, .045, .05), met, 0, .16, 0); add(C(.086, .086, .012, 24), blk, 0, .13, 0); add(C(.086, .086, .012, 24), blk, 0, .02, 0);
  } else if (id === 'robot') {
    const tin = M.paint(0xa9b8c4, .3, .6), red = M.paint(0xc8392c, .4), eye = M.emissive(0xffd34a, 1.5);
    add(B(.18, .2, .12), tin, 0, .2, 0); add(B(.14, .11, .11), tin, 0, .36, 0); add(C(.006, .006, .07), tin, 0, .45, 0); add(S(.018), red, 0, .49, 0);
    add(S(.02), eye, -.035, .37, .056); add(S(.02), eye, .035, .37, .056); add(B(.1, .05, .01), red, 0, .21, .062);
    for (const sx of [-1, 1]) { add(B(.04, .14, .05), tin, sx * .115, .2, 0); add(B(.055, .1, .07), red, sx * .045, .05, 0); }
  }
  g.scale.setScalar(1.4); return g;
}
function glowTex(hex) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, hex); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv);
}
function arrowMesh() {
  const s = new THREE.Shape(); s.moveTo(0, 1.1); s.lineTo(.62, .3); s.lineTo(.24, .3); s.lineTo(.24, -.7); s.lineTo(-.24, -.7); s.lineTo(-.24, .3); s.lineTo(-.62, .3); s.closePath();
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); // tip points toward -z; we rotate the group so -z faces the goal
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd21a, transparent: true, opacity: .92, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const edge = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x161616, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, fog: false })); edge.scale.setScalar(1.18); edge.position.y = -.01;
  const g = new THREE.Group(); g.add(edge, m); g.renderOrder = 3; return g;
}

const hunt = {
  id: 'hunt', icon: 'magnifier', color: '#ff8a3d', ITEMS,
  t: 0, on: false, done: false, found: new Set(), hints: {}, target: null, sinceFound: 0, sinceHint: 1e9, idle: 0, minD: 1e9, beepAcc: 0, beepUntil: 0, glowUntil: 0, arrowOn: false, picking: [],

  build(ctx) {
    const { scene } = ctx; this.ctx = ctx;
    for (const it of ITEMS) {
      const root = new THREE.Group(); root.position.set(it.x, heightAt(it.x, it.z), it.z); scene.add(root);
      const model = makeItem(it.id); model.rotation.y = Math.random() * 6; root.add(model);
      const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(it.color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .7 }));
      spark.position.y = .45; spark.scale.setScalar(1.1); root.add(spark);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 26, 12, 1, true), new THREE.MeshBasicMaterial({ color: it.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      beam.position.y = 13; beam.visible = false; root.add(beam);
      root.visible = false; Object.assign(it, { root, model, spark, beam, ph: Math.random() * 6 });
    }
    this.arrow = arrowMesh(); this.arrow.visible = false; scene.add(this.arrow);
    pictoSign(scene, START_SIGN.x, START_SIGN.z, 'magnifier', { bg: this.color, h: 2.1, size: 1 }); // the hunt board at camp
    // ---- HUD: menu button (top right), checklist (top), hint button (bottom right), hint chip, hunt list overlay ----
    const hb = document.createElement('button'); hb.id = 'huntbtn'; hb.className = 'rbtn'; hb.setAttribute('aria-label', 'Scavenger hunt'); hb.innerHTML = img('magnifier', { col: '#161616' });
    $('#hud .tr').insertBefore(hb, $('#suitbtn')); bindPress(hb, () => this.menu());
    const bar = this.bar = document.createElement('div'); bar.id = 'huntbar';
    bar.innerHTML = ITEMS.map(it => `<b data-id="${it.id}">${img(it.id, { bg: it.color, ring: '#fff', size: 112 })}<i>${img('check', { col: '#fff', bg: '#3fae3a', size: 64 })}</i></b>`).join('');
    bindPress(bar, () => this.menu()); $('#hud').appendChild(bar);
    const hint = document.createElement('button'); hint.id = 'hintbtn'; hint.setAttribute('aria-label', 'Hint'); hint.innerHTML = img('bulb', { col: '#161616' }); bindPress(hint, () => this.hint(false)); document.body.appendChild(hint);
    const chip = this.chip = document.createElement('div'); chip.id = 'hintchip'; chip.innerHTML = '<span class="pic"></span><span class="lvl"></span><span class="txt"></span>'; document.body.appendChild(chip);
    const ov = document.createElement('div'); ov.id = 'huntov';
    ov.innerHTML = `<div class="inner"><div class="hgrid">${ITEMS.map(it => `<div class="hcard" data-id="${it.id}"><div class="pic">${img(it.id, { bg: it.color, size: 200 })}</div><i>${img('check', { col: '#fff', bg: '#3fae3a', size: 96 })}</i>${it.zone ? `<em style="background:${RINGS.find(r => r.id === it.zone).color}">${it.zone}</em>` : ''}</div>`).join('')}</div>
      <div class="hbtns"><button class="h-hint" aria-label="Hint">${img('bulb', { col: '#161616' })}</button><button class="h-restart" aria-label="Start over">${img('restart', { col: '#fff' })}</button></div></div>
      <button class="close" aria-label="Close">${img('close', { col: '#fff' })}</button>`;
    document.body.appendChild(ov); this.ov = ov;
    bindPress(ov.querySelector('.close'), () => this.closeMenu());
    bindPress(ov.querySelector('.h-hint'), () => { this.closeMenu(); this.hint(false); });
    bindPress(ov.querySelector('.h-restart'), () => { this.closeMenu(); this.restart(); });
    // restore saved progress
    const sv = ctx.save.hunt || {}; this.found = new Set((sv.found || []).filter(id => ITEMS.some(i => i.id === id))); this.hints = sv.hints || {}; this.on = !!sv.on; this.done = this.on && this.found.size >= ITEMS.length;
    this.refresh();
  },
  // after the map exists: a big hunt button on the map + a pin for an item you're being pointed to
  ready(ctx) {
    const m = $('#mo-map'), b = document.createElement('button'); b.id = 'mo-hunt'; b.setAttribute('aria-label', 'Scavenger hunt'); b.innerHTML = img('magnifier', { bg: this.color, ring: '#fff', size: 160 });
    b.onclick = () => { ctx.ui.closeMap(); this.menu(); }; m.parentNode.appendChild(b);
    this.mapHint = null;
  },
  enter(ctx) { if (this.on && !this.done) { this.refresh(); ctx.Narrator.play('hunt_resume', { prio: 1, queue: true }); } },
  persist() { const s = this.ctx.save; s.hunt = { on: this.on, found: [...this.found], hints: this.hints }; s.write(); },
  // ---- menu button: start, or open the hunt list ----
  menu() {
    const ctx = this.ctx; if (ctx.ui.wardrobeOpen()) ctx.ui.closeWardrobe();
    if (!this.on) return this.start();
    this.ov.classList.add('on'); this.refresh();
    ctx.Narrator.play(this.done ? 'hunt_done' : 'hunt_menu', { prio: 4 });
  },
  closeMenu() { this.ov.classList.remove('on'); },
  isOpen() { return this.ov.classList.contains('on'); },
  start() {
    const ctx = this.ctx; this.on = true; this.done = false; this.found.clear(); this.hints = {}; this.resetTimers(); this.target = null; this.persist(); this.refresh();
    ctx.Sfx.chime(); ctx.ui.flash('magnifier', this.color); ctx.Narrator.play('hunt_intro', { prio: 5 });
  },
  restart() { const ctx = this.ctx; this.start(); ctx.Narrator.play('hunt_restart', { prio: 6 }); ctx.Narrator.play('hunt_intro', { prio: 5, queue: true }); },
  resetTimers() { this.sinceFound = 0; this.sinceHint = 1e9; this.idle = 0; this.minD = 1e9; this.beepUntil = 0; this.glowUntil = 0; this.arrowOn = false; this.autoCount = 0; },
  left() { return ITEMS.filter(it => !this.found.has(it.id)); },
  refresh() {
    const on = this.on && !this.done;
    document.body.classList.toggle('hunting', this.on);
    $('#hintbtn').classList.toggle('on', on);
    this.bar.querySelectorAll('b').forEach(b => { b.classList.toggle('got', this.found.has(b.dataset.id)); b.classList.toggle('tgt', !!this.target && this.target.id === b.dataset.id && on); });
    this.ov.querySelectorAll('.hcard').forEach(c => c.classList.toggle('got', this.found.has(c.dataset.id)));
    for (const it of ITEMS) it.root.visible = this.on && !this.found.has(it.id);
    if (!on) { this.arrow.visible = false; this.chip.classList.remove('on'); }
  },
  // nearest thing you can reach in your current suit; otherwise the nearest one at all (the hint then names the suit)
  pickTarget() {
    if (this.target && !this.found.has(this.target.id)) return this.target;
    const h = this.ctx.hero, d = it => Math.hypot(it.x - h.pos.x, it.z - h.pos.z), L = this.left();
    const ok = L.filter(it => it.level <= h.level).sort((a, b) => d(a) - d(b)), all = L.slice().sort((a, b) => d(a) - d(b));
    return ok[0] || all[0] || null;
  },
  // progressive hint: 1 vague (+ glow), 2 specific (+ beeps), 3 point the way (arrow + beeps + beam + map pin)
  hint(auto) {
    const ctx = this.ctx, N = ctx.Narrator;
    if (!this.on) return this.start();
    if (this.done) return N.play('hunt_done', { prio: 5 });
    const it = this.target = this.pickTarget(); if (!it) return;
    const lvl = this.hints[it.id] = Math.min(3, (this.hints[it.id] || 0) + 1);
    const need = ctx.hero.level < it.level ? 'hunt_need_' + it.zone : null;
    const seq = lvl === 1 ? ['hunt_h1_' + it.id, need] : lvl === 2 ? ['hunt_h2_' + it.id, need, 'hunt_beeps'] : [need, 'hunt_arrow'];
    const lines = seq.filter(Boolean);
    if (auto) { N.play('hunt_auto', { prio: 3 }); lines.forEach(l => N.play(l, { prio: 3, queue: true })); }
    else { N.play(lines[0], { prio: 6 }); lines.slice(1).forEach(l => N.play(l, { prio: 6, queue: true })); }
    this.glowUntil = this.t + 60; if (lvl >= 2) this.beepUntil = lvl === 3 ? 1e9 : this.t + 50; this.arrowOn = lvl >= 3;
    this.sinceHint = 0; this.idle = 0; this.minD = 1e9; this.hinting = true; clearTimeout(this._hintT); this._hintT = setTimeout(() => { this.hinting = false; }, 9000);
    ctx.Sfx.pop(); ctx.ui.flash('bulb', '#f4d21b');
    // short caption chip: item picture + 1/2/3 bulbs + a few words (or the suit you need)
    const tips = HUNT_TIPS[it.id] || [], txt = need ? `Need Level ${it.zone} suit` : lvl === 3 ? 'Follow the arrow' : tips[lvl - 1] || '';
    this.chip.querySelector('.pic').innerHTML = img(it.id, { bg: it.color, ring: '#fff', size: 112 });
    this.chip.querySelector('.lvl').innerHTML = img(lvl === 3 ? 'play' : 'bulb', { col: '#161616', bg: '#f4d21b', size: 72 });
    this.chip.querySelector('.txt').textContent = txt; this.chip.classList.add('on'); clearTimeout(this._chipT); this._chipT = setTimeout(() => this.chip.classList.remove('on'), 9000);
    // map pin for the item you're being pointed to
    if (lvl >= 3 && this.ctx.ui.mapPin) { if (this.mapHint) this.mapHint.remove(); this.mapHint = this.ctx.ui.mapPin({ id: 'hunt-' + it.id, x: it.x, z: it.z }, it.id, it.color, '#fff', 'place hunthint', () => this.ctx.travel(it.x + 2.5, it.z + 2.5)); }
    this.refresh(); return lvl;
  },
  // where the arrow should point: the item, or first the area's changing closet / out of your area / in through its gate
  waypoint(it) {
    const h = this.ctx.hero, p = h.pos, hz = ringOf(p.x, p.z), iz = ringOf(it.x, it.z), gateOf = r => ({ x: r.gate[0], z: r.gate[1] });
    if (hz && hz !== iz) { const g = gateOf(hz); return Math.hypot(p.x - g.x, p.z - g.z) < 3.5 ? { x: g.x, z: g.z + 5 } : { x: g.x, z: g.z - 3 }; }
    if (iz && hz !== iz) {
      if (h.level < it.level) { const c = this.ctx.area.closets.find(c => c.ring === iz); if (c) return c.inside; }
      const g = gateOf(iz); return Math.hypot(p.x - g.x, p.z - g.z) < 3.5 ? { x: g.x, z: g.z - 5 } : { x: g.x, z: g.z + 3 };
    }
    return it;
  },
  pick(it) {
    const ctx = this.ctx; this.found.add(it.id); if (this.target === it) this.target = null; delete this.hints[it.id];
    this.picking.push({ it, k: 0 }); ctx.Sfx.chime(); this.resetTimers(); this.chip.classList.remove('on'); if (this.mapHint) { this.mapHint.remove(); this.mapHint = null; }
    const b = this.bar.querySelector(`b[data-id="${it.id}"]`); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    const left = ITEMS.length - this.found.size;
    ctx.Narrator.play('hunt_found_' + it.id, { prio: 7 });
    if (left === 1) ctx.Narrator.play('hunt_one_left', { prio: 7, queue: true });
    if (left === 0) { this.done = true; ctx.Narrator.play('hunt_win', { prio: 7, queue: true }); setTimeout(() => { ctx.Sfx.win(); ctx.ui.celebrate(); }, 1200); ctx.save.stars = (ctx.save.stars || 0) + 1; if (ctx.ranks) ctx.ranks.mission('hunt'); }
    this.persist(); this.refresh();
  },
  update(dt, ctx) {
    this.t += dt; const t = this.t;
    for (let i = this.picking.length - 1; i >= 0; i--) { const pk = this.picking[i]; pk.k += dt / .9; const r = pk.it.root; r.visible = pk.k < 1; r.position.y = heightAt(pk.it.x, pk.it.z) + pk.k * 1.6; r.scale.setScalar(Math.max(.01, 1 + pk.k * .6 - pk.k * pk.k * 1.5)); pk.it.model.rotation.y += dt * 9; if (pk.k >= 1) { r.scale.setScalar(1); r.position.y = heightAt(pk.it.x, pk.it.z); this.picking.splice(i, 1); } }
    if (!this.on || this.done || !ctx.started || ctx.realm !== 'world') { this.arrow.visible = false; return; }
    const h = ctx.hero, p = h.pos, tgt = this.target && !this.found.has(this.target.id) ? this.target : null;
    for (const it of ITEMS) {
      if (this.found.has(it.id)) continue;
      const d = Math.hypot(p.x - it.x, p.z - it.z), hinted = it === tgt && t < this.glowUntil, pulse = .5 + .5 * Math.sin(t * 4 + it.ph);
      it.model.rotation.y += dt * .5; it.model.position.y = .08 + .05 * Math.sin(t * 2 + it.ph);
      it.spark.material.opacity = hinted ? .7 + .3 * pulse : d < 22 ? (.35 + .35 * pulse) * (1 - d / 22) : 0; it.spark.scale.setScalar(hinted ? 1.8 + pulse * .8 : 1.1);
      it.beam.visible = it === tgt && (this.arrowOn || hinted); it.beam.material.opacity = .1 + .06 * pulse;
      if (d < PICK_R && !this.picking.some(pk => pk.it === it)) this.pick(it);
    }
    if (this.done) return;
    // beeps: faster when closer (Geiger style)
    if (tgt && t < this.beepUntil) {
      const d = Math.hypot(p.x - tgt.x, p.z - tgt.z), iv = Math.max(.12, Math.min(1.5, .1 + d / 45));
      this.beepAcc -= dt; if (this.beepAcc <= 0) { this.beepAcc = iv; ctx.Sfx.tone(d < 6 ? 1560 : 1250, .07, { g: .11, type: 'sine' }); const hb = $('#hintbtn'); hb.classList.remove('beep'); void hb.offsetWidth; hb.classList.add('beep'); }
    }
    // breadcrumb trail + beam + screen-edge pointer (full path through gates/closets)
    this.arrow.visible = false;
    if (tgt && this.arrowOn && ctx.guide) {
      const hz = ringOf(p.x, p.z), iz = ringOf(tgt.x, tgt.z), path = [{ x: p.x, z: p.z }];
      if (hz && hz !== iz) path.push({ x: hz.gate[0], z: hz.gate[1] });
      if (iz && hz !== iz) {
        if (ctx.hero.level < tgt.level) { const c = (ctx.area.closets || []).find(c => c.ring === iz); if (c) path.push({ x: (c.front || c.inside).x, z: (c.front || c.inside).z }); }
        path.push({ x: iz.gate[0], z: iz.gate[1] });
      }
      path.push({ x: tgt.x, z: tgt.z });
      ctx.guide.set('hunt', p, tgt, { path, color: 0xff8a3d, icon: tgt.id || 'magnifier', needSuit: ctx.hero.level < tgt.level, level: tgt.level });
    } else if (ctx.guide) ctx.guide.clear('hunt');
    // automatic hints when needed (not too chatty)
    const busy = ctx.overlay || ctx.activeGame || ctx.Narrator.busy();
    this.sinceFound += dt; this.sinceHint += dt; this.idle = h.speed < .15 ? this.idle + dt : 0;
    const near = this.pickTarget(); if (near) { const d = Math.hypot(p.x - near.x, p.z - near.z); this.minD = Math.min(this.minD, d); this.wander = d - this.minD; }
    $('#hintbtn').classList.toggle('pulse', this.sinceFound > 45 && this.sinceHint > 25);
    const gap = AUTO_GAP + Math.min(60, (this.autoCount || 0) * 15);
    if (!busy && this.sinceHint > gap && (this.sinceFound > 75 || (this.idle > 25 && this.sinceFound > 35) || (this.wander > 35 && this.sinceFound > 30))) { this.autoCount = (this.autoCount || 0) + 1; this.hint(true); }
  },
};
export default hunt;
