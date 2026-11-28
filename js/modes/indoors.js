// BUILDINGS — every ruin can be entered. Walk into its dark doorway: the screen fades and you are inside
// (interiors are built on demand far away, see interior.js). Collect gas masks, oxygen tanks and Soviet GP-5 masks
// for points; some buildings are old rusted labs; Level A crew members guard back rooms unless you wear Level A.
import * as THREE from 'three';
import { buildInterior } from '../interior.js';
import { KINDS, RESPAWN, freshPickupId } from '../pickups.js';
import { picto } from '../icons.js';
import { Crew } from '../actors.js';
import { world, heightAt } from '../world.js';

const ENTER_R = .95;
function doorTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#161616'; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill(); c.fillStyle = '#f4d21b'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); picto(c, 'door', 64, 64, 38); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }

const indoors = {
  id: 'indoors', cur: null, cache: new Map(), armed: true, t: 0, said: {}, warnT: -1e9, okSaid: false, popping: [], visited: new Set(),
  build(ctx) {
    this.ctx = ctx; const { scene } = ctx; this.list = ctx.area.buildings;
    const mat = new THREE.SpriteMaterial({ map: doorTex(), fog: true, depthWrite: false });
    for (const b of this.list) { const sp = new THREE.Sprite(mat); sp.scale.setScalar(.75); sp.position.set(b.door.x, heightAt(b.door.x, b.door.z) + 2.75, b.door.z); scene.add(sp); b.sprite = sp; }
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffe2b0, 0, 11, 1.4); l.userData.keep = true; scene.add(l); return l; });
    ctx.pointLights = this.lights;
    this.crew = new Crew(scene, { x: 9000, z: 9000, face: 0, indoor: true }); this.crew.fig.root.userData.keep = true; this.crew.fig.root.visible = false;
  },
  ready(ctx) { this.armed = true; },
  get inside() { return !!this.cur; },
  goIn(b, fromTest) {
    const ctx = this.ctx; if (this.cur || ctx.realm !== 'world') return;
    let it = this.cache.get(b.id); const idx = this.list.indexOf(b);
    if (!it) { it = buildInterior(b, 2000 + idx * 60, 0); ctx.scene.add(it.group); this.cache.set(b.id, it); }
    for (const i of it.items) { if (i.takenAt && this.t - i.takenAt < RESPAWN) i.root.visible = false; else { if (i.takenAt) { i.takenAt = 0; i.gen = (i.gen || 1) + 1; i.id = (i.baseId || i.id) + '_' + i.gen; } if (ctx.points) freshPickupId(i, ctx.points); i.root.visible = true; i.root.position.y = 0; i.root.scale.setScalar(1); } }
    ctx.ui.fade(true); ctx.Sfx.creak();
    const go = () => {
      ctx.setOutdoors(false); ctx.realm = 'indoor'; ctx.realmOwner = this; this.cur = { b, it };
      it.group.visible = true; world.colliders.push(...it.colliders);
      this.saveCam = { dist: ctx.controls.dist, pitch: ctx.controls.tPitch }; ctx.controls.dist = 2.5; ctx.controls.tPitch = .32;
      ctx.scene.background = new THREE.Color(0x15130f); ctx.scene.fog.color.set(0x1c1a16); ctx.scene.fog.density = .03;
      it.lights.forEach((l, i) => { const L = this.lights[i]; L.position.set(l.x, l.y, l.z); L.color.set(l.color); L.intensity = 7; L.userData.flick = l.flick; });
      // the guard
      const cr = this.crew; cr.fig.root.visible = !!it.guard; this.okSaid = false;
      if (it.guard) { const h = ctx.hero.level >= 4 ? it.guard.aside : it.guard.block; cr.home.set(h.x, 0, h.z); cr.pos.copy(cr.home); cr.target.copy(cr.home); cr.face = it.guard.face; cr.heading = it.guard.face; cr.col.x = h.x; cr.col.z = h.z; }
      else { cr.home.set(9000, 0, 9000); cr.pos.copy(cr.home); cr.col.x = 9000; cr.col.z = 9000; }
      ctx.place(it.entry.x, it.entry.z, it.entry.heading); this.armed = false;
      if (!this.visited.has(b.id)) { this.visited.add(b.id); ctx.Narrator.play(it.lab ? 'in_lab' : (this.said.enter ? 'in_enter2' : 'in_enter'), { prio: 4 }); this.said.enter = true; }
      setTimeout(() => ctx.ui.fade(false), 120);
    };
    fromTest ? go() : setTimeout(go, 380);
  },
  leaveRealm(instant) {
    const ctx = this.ctx, c = this.cur; if (!c) return;
    c.it.group.visible = false; const set = new Set(c.it.colliders); world.colliders = world.colliders.filter(x => !set.has(x));
    this.crew.fig.root.visible = false; this.crew.col.x = 9000; this.crew.col.z = 9000; this.lights.forEach(l => l.intensity = 0);
    ctx.controls.dist = this.saveCam.dist; ctx.controls.tPitch = this.saveCam.pitch;
    ctx.setOutdoors(true); ctx.realm = 'world'; ctx.realmOwner = null; this.cur = null; ctx.ui.bubble(false);
    if (!instant) ctx.place(c.b.out.x, c.b.out.z, c.b.outHeading);
    this.armed = false;
  },
  exit() { const ctx = this.ctx; ctx.ui.fade(true); ctx.Sfx.creak(); setTimeout(() => { this.leaveRealm(false); setTimeout(() => ctx.ui.fade(false), 120); }, 380); this.leaving = true; setTimeout(() => this.leaving = false, 600); },
  update(dt, ctx) {
    this.t += dt; const h = ctx.hero, p = h.pos;
    for (let i = this.popping.length - 1; i >= 0; i--) { const q = this.popping[i]; q.k += dt / .7; q.root.position.y = q.k * 1.2; q.root.scale.setScalar(1 + q.k * .6); if (q.k >= 1) { q.root.visible = false; q.root.position.y = 0; q.root.scale.setScalar(1); this.popping.splice(i, 1); } }
    if (!ctx.started) return;
    if (!this.cur) {
      if (ctx.realm !== 'world' || ctx.activeGame || ctx.overlay) return;
      let near = null, nd = 1e9;
      for (const b of this.list) { const d = Math.hypot(p.x - b.trig.x, p.z - b.trig.z); if (d < nd) { nd = d; near = b; } b.sprite.material.opacity = 1; }
      if (!this.armed) { if (nd > 2.2) this.armed = true; return; }
      if (near && nd < ENTER_R) this.goIn(near);
      return;
    }
    const { it } = this.cur;
    // atmosphere: dim, dusty; lab tubes and screens flicker (gently)
    ctx.light.sun.intensity = .05; ctx.light.hemi.intensity = .32; ctx.scene.environmentIntensity = .3; ctx.Sfx.setAmbience(.04, it.lab ? .22 : .08);
    for (const f of it.fl) { const n = Math.sin(this.t * 13 + f.ph) * Math.sin(this.t * 3.1 + f.ph * 2); f.m.emissiveIntensity = f.blink ? (Math.sin(this.t * 4 + f.ph) > 0 ? f.base : .05) : (n > .85 ? .08 : f.base * (.85 + .15 * Math.sin(this.t * 40 + f.ph))); }
    this.lights.forEach((L, i) => { if (L.userData.flick) { const n = Math.sin(this.t * 11 + i) * Math.sin(this.t * 2.3 + i * 3); L.intensity = n > .8 ? 1.2 : 6.5; } });
    if (Math.random() < dt * .08) ctx.Sfx.tone(1800 + Math.random() * 900, .08, { g: .03, slide: .6 }); // drip
    // collectibles (respawn after ~2.5 minutes so exploring stays exciting)
    for (const i of it.items) {
      if (!i.root.visible && i.takenAt && this.t - i.takenAt > RESPAWN) { i.takenAt = 0; i.gen = (i.gen || 1) + 1; i.id = (i.baseId || i.id) + '_' + i.gen; i.root.visible = true; i.root.position.y = 0; i.root.scale.setScalar(1); }
      if (i.root.visible && ctx.points) freshPickupId(i, ctx.points);
      if (!i.root.visible || this.popping.some(q => q.root === i.root)) continue;
      i.glow.material.opacity = .45 + .25 * Math.sin(this.t * 3 + i.x);
      i.root.children[0].rotation.y += dt * .6;
      if (Math.hypot(p.x - i.x, p.z - i.z) < 1.7) {
        const k = KINDS[i.kind], first = !this.said[i.kind]; this.said[i.kind] = true;
        freshPickupId(i, ctx.points);
        if (ctx.points.add(i.id, k.pts, 'pts_' + i.kind + (first ? '' : '2'), { icon: k.icon, color: k.color })) { i.takenAt = this.t; this.popping.push({ root: i.root, k: 0 }); }
      }
    }
    // the guard
    if (it.guard) {
      const cr = this.crew, ok = h.level >= 4, g = ok ? it.guard.aside : it.guard.block; cr.home.set(g.x, 0, g.z);
      const d = Math.hypot(p.x - it.guard.block.x, p.z - it.guard.block.z);
      cr.target.copy(cr.home);
      if (!ok && d < 5) { cr.warnT = Math.max(cr.warnT, 1.5); if (this.t - this.warnT > 12) { this.warnT = this.t; ctx.Narrator.play('crew_in_stop', { prio: 6 }); } }
      if (ok && d < 5 && !this.okSaid) { this.okSaid = true; ctx.Narrator.play('crew_in_ok', { prio: 5 }); }
      cr.update(dt, p); cr.target.copy(cr.home);
      if (!ok && d < 5) { const v = new THREE.Vector3(cr.pos.x, 2.25, cr.pos.z).project(ctx.camera); ctx.ui.bubble(v.z < 1, (v.x * .5 + .5) * innerWidth + 170, (-v.y * .5 + .5) * innerHeight, ctx.thumbs.A, '#d8342a'); }
      else ctx.ui.bubble(false);
    }
    // walk out through the bright doorway
    if (!this.leaving && p.z > it.exitAt.z && Math.abs(p.x - it.exitAt.x) < .8) this.exit();
  },
};
export default indoors;
