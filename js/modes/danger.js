// DANGER — a shared kid-safe alarm system used by radiation storms and zombie chases.
// Storms stay on a timer. Chases start when the explorer walks within ~12 m of a zombie
// (short growl + warning + highlighted hides, then the chase). A cooldown after hiding or
// waking keeps a chase from re-triggering instantly. A warning always comes first. Glowing
// beacons and a screen arrow point to nearby hiding spots (tents, doorways, little tin sheds).
// A hide is always within a short walk; the timer is generous. "Dying" is just a fade, then
// waking up at the medic tent with no star loss. Auto storms wait several minutes so they
// don't surprise a test run.
import * as THREE from 'three';
import { heightAt, world, CAMP } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { glowSprite } from '../pickups.js';

const WARN = 7, ACTIVE = 22, COOL = 90, CHASE_COOL = 40, FIRST_AUTO = 300, HIDE_R = 3.4, REACH = 14, CHASE_R = 12;
const $ = s => document.querySelector(s);

function arrowMesh(color = 0xffd21a) {
  const s = new THREE.Shape(); s.moveTo(0, 1.1); s.lineTo(.62, .3); s.lineTo(.24, .3); s.lineTo(.24, -.7); s.lineTo(-.24, -.7); s.lineTo(-.24, .3); s.lineTo(-.62, .3); s.closePath();
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const edge = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x161616, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, fog: false })); edge.scale.setScalar(1.18); edge.position.y = -.01;
  const g = new THREE.Group(); g.add(edge, m); g.renderOrder = 4; return g;
}
function beaconTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,200,1)'); g.addColorStop(.45, 'rgba(255,210,40,.85)'); g.addColorStop(1, 'rgba(255,180,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv);
}
// a little corrugated hide-hut, open on +z
function hut(scene, x, z) {
  const g = new THREE.Group(), y = heightAt(x, z); g.position.set(x, y, z); scene.add(g);
  const mat = M.rust(0x8a7a66);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, .08), mat); back.position.set(0, .9, -1); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.8, 2), mat); w.position.set(sx * 1.1, .9, 0); g.add(w); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, .08, 2.3), mat); roof.position.set(0, 1.85, 0); roof.rotation.z = .08; g.add(roof);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  world.addBox(x, z - .15, 1.15, 1.05);
  return g;
}

const danger = {
  id: 'danger', auto: true, kind: null, state: 'idle', t: 0, age: 0, cool: 0, wait: FIRST_AUTO, storm: 0, hides: [], lit: [], extra: null,
  build(ctx) {
    this.ctx = ctx;
    // permanent hide huts in open land so a glowing spot is never far
    const huts = [[-78, 72], [32, 88], [78, 80], [0, 70], [-40, 68], [40, 68], [0, 48], [-55, 64], [55, 64], [-20, 78], [18, 78]];
    this.spots = [];
    for (const [x, z] of huts) { hut(ctx.scene, x, z); this.spots.push({ x, z, r: HIDE_R, kind: 'hut', icon: 'hide' }); }
    // beacons / arrow (hidden until an event)
    this.tex = beaconTex();
    this.marks = [0, 1, 2].map(() => {
      const g = new THREE.Group(); g.visible = false; ctx.scene.add(g);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .05, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd21a, transparent: true, opacity: .85, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      ring.position.y = .04; g.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.28, .55, 10, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe566, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
      beam.position.y = 5; g.add(beam);
      const sp = glowSprite('#ffd21a', 2.4, .9); sp.position.y = 2.4; g.add(sp);
      const ico = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, transparent: true, depthWrite: false, fog: false })); ico.scale.set(1.1, 1.1, 1); ico.position.y = 3.3; g.add(ico);
      return { g, ring, beam, sp, ico };
    });
    this.arrow = arrowMesh(); this.arrow.visible = false; ctx.scene.add(this.arrow);
    // HUD: picture of a hiding spot + a pointer + a shrinking timer ring (no reading needed)
    const hud = this.hud = document.createElement('div'); hud.id = 'hidehud';
    hud.innerHTML = `<i class="ring"></i><img class="pic" alt=""><i class="arr"></i>`;
    document.body.appendChild(hud);
    this.pic = hud.querySelector('.pic'); this.arrEl = hud.querySelector('.arr');
    ctx.danger = this;
  },
  ready(ctx) {
    const area = ctx.area;
    if (area.medic) this.spots.push({ x: area.medic.x, z: area.medic.z + 1.6, r: 4, kind: 'tent', icon: 'cross' });
    if (area.vet) this.spots.push({ x: area.vet.x, z: area.vet.z + 1.6, r: 3.6, kind: 'tent', icon: 'paw' });
    // suit + command tents (entrances roughly on +z of the group, close enough)
    this.spots.push({ x: 8.5, z: 96.8, r: 3.6, kind: 'tent', icon: 'hanger' });
    this.spots.push({ x: 6, z: 106, r: 3.6, kind: 'tent', icon: 'tent' });
    for (const b of area.buildings || []) this.spots.push({ x: b.door.x, z: b.door.z, r: 3.2, kind: 'door', icon: 'door' });
    for (const c of area.closets || []) this.spots.push({ x: c.front.x, z: c.front.z, r: 3.2, kind: 'closet', icon: 'hanger' });
  },
  // nearest hide; if the closest is too far, drop a temporary hut ~8 m away
  nearest(p) {
    let best = null, bd = 1e9;
    for (const s of this.spots) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = s; } }
    if (bd > REACH) {
      const a = best ? Math.atan2(best.x - p.x, best.z - p.z) : Math.atan2(CAMP.x - p.x, CAMP.z - p.z);
      const x = p.x + Math.sin(a) * 8, z = p.z + Math.cos(a) * 8;
      if (this.extra) { this.ctx.scene.remove(this.extra.g); this.spots = this.spots.filter(s => s !== this.extra.s); }
      const g = hut(this.ctx.scene, x, z); const s = { x, z, r: HIDE_R, kind: 'hut', icon: 'hide', temp: true };
      this.spots.push(s); this.extra = { g, s }; best = s;
    }
    return best;
  },
  start(kind = 'storm') {
    const ctx = this.ctx; if (!ctx.started || ctx.realm !== 'world' || ctx.activeGame) return false;
    if (this.state !== 'idle') this.clear(true);
    this.kind = kind === 'chase' ? 'chase' : 'storm'; this.state = 'warn'; this.age = 0; this.caught = 0; this.token = (this.token || 0) + 1;
    const p = ctx.hero.pos, goal = this.nearest(p); this.goal = goal;
    // light the nearest 3
    const ranked = this.spots.map(s => ({ s, d: Math.hypot(p.x - s.x, p.z - s.z) })).sort((a, b) => a.d - b.d).slice(0, 3);
    this.lit = ranked.map((r, i) => { this.light(this.marks[i], r.s, r.s.icon); return r.s; });
    this.arrow.visible = true; this.hud.classList.add('on', this.kind); document.querySelector('#vignette').classList.toggle('storm', this.kind === 'storm'); this.pic.src = iconURL(goal.icon, { bg: '#ffd21a', ring: '#161616', size: 160 });
    if (this.kind === 'storm') { ctx.Sfx.siren(true); ctx.Narrator.play('storm_warn', { prio: 9 }); ctx.ui.flash('trefoil', '#3d8a2a'); }
    else {
      ctx.Sfx.growl(); ctx.Narrator.play('chase_warn', { prio: 9 }); ctx.ui.flash('hide', '#c45a1e');
      this.wave = [];
      // existing infected start a faster shuffle; two more appear ~16 m away (never on top of the kid)
      for (let i = 0; i < 2; i++) {
        const a = Math.atan2(p.x - CAMP.x, p.z - CAMP.z) + (i ? .9 : -.9), x = p.x + Math.sin(a) * 16, z = p.z + Math.cos(a) * 16;
        const zed = new (ctx.infected[0].constructor)(ctx.scene, { x, z, roam: 4 }); zed.speedK = 2.4; zed.fig.root.userData.keep = true; this.wave.push(zed); ctx.infected.push(zed);
      }
      for (const z of ctx.infected) { z._oldK = z.speedK; z.speedK = Math.max(z.speedK, 2.1); z.roam = Math.max(z.roam, 30); }
    }
    for (const c of ctx.crews || []) c.warn(p);
    return true;
  },
  light(m, s, icon) {
    m.g.visible = true; m.g.position.set(s.x, heightAt(s.x, s.z), s.z);
    const tex = new THREE.TextureLoader().load(iconURL(icon, { bg: '#ffd21a', ring: '#161616', size: 128 })); tex.colorSpace = THREE.SRGBColorSpace; m.ico.material.map = tex; m.ico.material.needsUpdate = true;
  },
  hidden(p) { return this.lit.some(s => Math.hypot(p.x - s.x, p.z - s.z) < s.r) || (this.goal && Math.hypot(p.x - this.goal.x, p.z - this.goal.z) < this.goal.r); },
  succeed() {
    const ctx = this.ctx, line = this.kind === 'storm' ? 'storm_hide' : 'chase_hide';
    this.state = 'hide'; this.age = 0; ctx.Narrator.play(line, { prio: 9 }); ctx.Sfx.chime();
    if (this.kind === 'storm') ctx.Sfx.siren(false);
    ctx.points.add('hide_' + this.kind + '_' + Date.now(), 5, null, { icon: 'hide', color: '#ffd21a' });
  },
  allClear() {
    const ctx = this.ctx, line = this.kind === 'storm' ? 'storm_safe' : 'chase_safe';
    ctx.Narrator.play(line, { prio: 9 }); ctx.Sfx.pop(); const k = this.kind; this.clear(false); this.cool = k === 'chase' ? CHASE_COOL : COOL;
  },
  down() {
    const ctx = this.ctx, line = this.kind === 'storm' ? 'storm_down' : 'chase_down';
    this.state = 'down'; this.age = 0; ctx.Sfx.siren(false); ctx.Sfx.thud(); ctx.ui.fade(true); ctx.Narrator.play(line, { prio: 10 });
    // no star loss — just a nap at the medic tent
    const tok = this.token;
    setTimeout(() => {
      if (tok !== this.token) return;
      const m = ctx.area.medic; ctx.place(m.x, m.z + 2.2, Math.PI); ctx.S.infected = false;
      this.clear(true); setTimeout(() => ctx.ui.fade(false), 280);
    }, 900);
    this.cool = this.kind === 'chase' ? CHASE_COOL : COOL;
  },
  clear(silent) {
    this.token = (this.token || 0) + 1; this.state = 'idle'; this.kind = null; this.age = 0; this.storm = 0; this.hud.className = ''; document.querySelector('#vignette').classList.remove('storm');
    this.marks.forEach(m => m.g.visible = false); this.arrow.visible = false; this.lit = [];
    this.ctx.Sfx.siren(false);
    if (this.wave) {
      for (const z of this.wave) { this.ctx.scene.remove(z.fig.root); this.ctx.infected.splice(this.ctx.infected.indexOf(z), 1); }
      this.wave = null;
    }
    for (const z of this.ctx.infected || []) { if (z._oldK) { z.speedK = z._oldK; delete z._oldK; } }
    if (this.extra) { this.ctx.scene.remove(this.extra.g); this.spots = this.spots.filter(s => s !== this.extra.s); this.extra = null; }
  },
  stop() { this.clear(true); this.cool = 8; },
  // walk within ~12 m of a zombie: short warning, then the chase. Storms stay on the timer.
  maybeChase(ctx) {
    if (this.state !== 'idle' || this.cool > 0 || !this.auto) return false;
    if (!ctx.started || ctx.realm !== 'world' || ctx.activeGame || ctx.overlay) return false;
    const p = ctx.hero.pos;
    for (const z of ctx.infected || []) {
      if (Math.hypot(p.x - z.pos.x, p.z - z.pos.z) < CHASE_R) return this.start('chase');
    }
    return false;
  },
  update(dt, ctx) {
    this.t += dt;
    if (this.state === 'idle') {
      if (this.cool > 0) this.cool -= dt;
      if (this.auto && ctx.started && ctx.realm === 'world' && !ctx.activeGame && !ctx.overlay) {
        this.wait -= dt;
        if (this.wait <= 0) { this.wait = 140 + Math.random() * 40; this.start('storm'); }
        else if (this.cool <= 0) this.maybeChase(ctx);
      }
      return;
    }
    if (ctx.realm !== 'world' || ctx.activeGame) { // ducked into a building or a mini-game counts as hiding
      if (this.state === 'warn' || this.state === 'active') return this.succeed();
    }
    this.age += dt;
    const p = ctx.hero.pos;
    // keep the closest hide fresh (kid may run the other way)
    if (this.state === 'warn' || this.state === 'active') {
      const n = this.spots.reduce((b, s) => { const d = Math.hypot(p.x - s.x, p.z - s.z); return !b || d < b.d ? { s, d } : b; }, null);
      if (n && n.s !== this.goal && n.d + 1 < Math.hypot(p.x - this.goal.x, p.z - this.goal.z)) { this.goal = n.s; this.pic.src = iconURL(n.s.icon, { bg: '#ffd21a', ring: '#161616', size: 160 }); }
      if (this.hidden(p)) this.succeed();
    }
    if (this.state === 'warn' && this.age >= WARN) { this.state = 'active'; this.age = 0; if (this.kind === 'chase') ctx.Sfx.alarm(); }
    if (this.state === 'active') {
      if (this.kind === 'chase') {
        for (const z of ctx.infected) { if (Math.hypot(p.x - z.pos.x, p.z - z.pos.z) < 1.15) { this.caught += dt; if (this.caught > .45) return this.down(); } }
        if (this.age > .4) this.caught = Math.max(0, this.caught - dt);
      }
      if (this.age >= ACTIVE) return this.down();
    }
    if (this.state === 'hide' && this.age > 5) this.allClear();
    // visuals: arrow, HUD pointer, storm blend, pulsing beacons
    if (this.goal && this.arrow.visible) {
      const gx = this.goal.x, gz = this.goal.z, y = heightAt(p.x, p.z);
      this.arrow.position.set(p.x + (gx - p.x) * .18, y + .08, p.z + (gz - p.z) * .18);
      this.arrow.rotation.y = Math.atan2(gx - p.x, gz - p.z);
      const ang = Math.atan2(gx - p.x, gz - p.z) - ctx.controls.yaw; // yaw: cam looks along -Z rotated
      // screen pointer: 0 = up (away from camera)
      const screen = Math.atan2(Math.sin(ang), Math.cos(ang));
      this.arrEl.style.transform = `rotate(${screen}rad)`;
    }
    this.marks.forEach((m, i) => { if (!m.g.visible) return; const k = .7 + .3 * Math.sin(this.t * 4 + i); m.ring.scale.set(k, 1, k); m.sp.material.opacity = .6 + .35 * Math.sin(this.t * 5 + i); });
    if (this.kind === 'storm' && (this.state === 'warn' || this.state === 'active' || this.state === 'hide')) this.storm = Math.min(1, this.storm + dt * 1.6);
    else this.storm = Math.max(0, this.storm - dt * .6);
    // timer ring: 1 at the start of warn, 0 at the end of active
    const total = WARN + ACTIVE, left = this.state === 'warn' ? WARN + ACTIVE - this.age : this.state === 'active' ? ACTIVE - this.age : total;
    this.hud.style.setProperty('--t', Math.max(0, left / total));
    if (this.kind === 'chase' && this.state !== 'idle' && Math.random() < dt * .4) ctx.Sfx.alarm();
  },
};
export default danger;
