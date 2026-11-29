// DANGER — a shared kid-safe alarm system used by radiation storms and zombie chases.
// Storms stay on a timer (~3-4 min, never during a mini-game or other modal). The siren
// runs until a safe house, or a 30 s ring times out and the explorer wakes at the medic.
// Chases start when the explorer walks within ~3 m (10 feet) of a zombie (short growl +
// warning + looping music + highlighted hides). Zombies keep chasing until a safe zone,
// a reset, or a catch (infection, fade, wake at the medic). v0.14: a chase ALWAYS starts
// when the explorer gets within ~10 ft of a zombie — no cooldown, and it even interrupts a
// storm. The only exceptions: a mini-game or full-screen picture card is open, the explorer
// is in a safe zone (camp / a lit hide spot while hiding), or inside (bunker lab, buildings).
// When a chase ends, nearby zombies shuffle back a few steps so it doesn't instantly restart.
// The 3 s grace is warning time only. "Dying" is just a fade, then waking at the medic tent.
import * as THREE from 'three';
import { heightAt, world, CAMP, zoneAt } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { glowSprite } from '../pickups.js';

const WARN = 7, STORM_T = 30, COOL = 90, BACK_OFF = 7;
const FIRST_AUTO = 60, FIRST_VAR = 30, STORM_GAP = 60, STORM_GAP_VAR = 60; // first 60–90 s, then every 60–120 s
const HIDE_R = 3.4, REACH = 14, CHASE_R = 3, CHASE_GRACE = 3;
const HERO_RUN = 3.2, CHASE_SPD = HERO_RUN * 0.88, CHASE_BURST = HERO_RUN * 0.98, BURST_T = 1.2;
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
  FIRST_AUTO, FIRST_VAR, STORM_GAP, STORM_GAP_VAR, STORM_T, CHASE_R, CHASE_GRACE, CHASE_SPD, CHASE_BURST, BURST_T, HERO_RUN,
  build(ctx) {
    this.ctx = ctx;
    this.wait = FIRST_AUTO + Math.random() * FIRST_VAR;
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
    this.spots.push({ x: 8.5, z: 96.8, r: 3.6, kind: 'tent', icon: 'hanger' });
    this.spots.push({ x: 6, z: 106, r: 3.6, kind: 'tent', icon: 'tent' });
    for (const b of area.buildings || []) this.spots.push({ x: b.door.x, z: b.door.z, r: 3.2, kind: 'door', icon: 'door' });
    const bun = (ctx.GAMES || []).find(g => g.id === 'bunker');
    if (bun) this.spots.push({ x: (bun.doorWorld && bun.doorWorld.x) || bun.pos.x, z: (bun.doorWorld && bun.doorWorld.z) || (bun.pos.z - 3), r: 3.4, kind: 'door', icon: 'bunker' });
    for (const c of area.closets || []) this.spots.push({ x: c.front.x, z: c.front.z, r: 3.2, kind: 'closet', icon: 'hanger' });
  },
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
  modalBusy(ctx) {
    if (!ctx.started || ctx.realm !== 'world' || ctx.activeGame || ctx.overlay) return true;
    if (ctx.S && ctx.S.inCloset) return true;
    if (ctx.hunt && (ctx.hunt.hinting || (ctx.hunt.isOpen && ctx.hunt.isOpen()))) return true;
    return false;
  },
  inSafe(p, ctx) {
    if (ctx.realm !== 'world') return 'inside';
    if (this.hidden(p)) return 'hide';
    if (zoneAt(p.x, p.z).id === 'safe' || Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 16) return 'land';
    return null;
  },
  start(kind = 'storm') {
    const ctx = this.ctx; if (!ctx.started || ctx.realm !== 'world' || ctx.activeGame) return false;
    if (this.state !== 'idle') this.clear(true);
    this.kind = kind === 'chase' ? 'chase' : 'storm'; this.state = 'warn'; this.age = 0; this.caught = 0; this.grace = this.kind === 'chase' ? CHASE_GRACE : 0;
    this.token = (this.token || 0) + 1;
    const p = ctx.hero.pos, goal = this.nearest(p); this.goal = goal;
    const ranked = this.spots.map(s => ({ s, d: Math.hypot(p.x - s.x, p.z - s.z) })).sort((a, b) => a.d - b.d).slice(0, 3);
    this.lit = ranked.map((r, i) => { this.light(this.marks[i], r.s, r.s.icon); return r.s; });
    this.arrow.visible = false; this.hud.classList.add('on', this.kind); document.querySelector('#vignette').classList.toggle('storm', this.kind === 'storm'); this.pic.src = iconURL(goal.icon, { bg: '#ffd21a', ring: '#161616', size: 160 });
    if (this.kind === 'storm') { ctx.Sfx.siren(true); ctx.Narrator.play('storm_warn', { prio: 9 }); ctx.ui.flash('trefoil', '#3d8a2a'); }
    else {
      ctx.Sfx.growl(); ctx.Sfx.chaseMusic && ctx.Sfx.chaseMusic(true); ctx.Narrator.play('chase_warn', { prio: 9 }); ctx.ui.flash('hide', '#c45a1e');
      this.wave = [];
      for (let i = 0; i < 2; i++) {
        const a = Math.atan2(p.x - CAMP.x, p.z - CAMP.z) + (i ? .9 : -.9), x = p.x + Math.sin(a) * 16, z = p.z + Math.cos(a) * 16;
        const zed = new (ctx.infected[0].constructor)(ctx.scene, { x, z, roam: 4 });
        zed.fig.root.userData.keep = true; zed.pursue = true; zed.burstT = BURST_T; this.wave.push(zed); ctx.infected.push(zed);
      }
      for (const z of ctx.infected) { z.pursue = true; z.burstT = BURST_T; z.roam = Math.max(z.roam, 30); }
    }
    for (const c of ctx.crews || []) c.warn(p);
    return true;
  },
  light(m, s, icon) {
    m.g.visible = true; m.g.position.set(s.x, heightAt(s.x, s.z), s.z);
    const tex = new THREE.TextureLoader().load(iconURL(icon, { bg: '#ffd21a', ring: '#161616', size: 128 })); tex.colorSpace = THREE.SRGBColorSpace; m.ico.material.map = tex; m.ico.material.needsUpdate = true;
  },
  hidden(p) { return this.lit.some(s => Math.hypot(p.x - s.x, p.z - s.z) < s.r) || (this.goal && Math.hypot(p.x - this.goal.x, p.z - this.goal.z) < this.goal.r); },
  musicOff() { const s = this.ctx && this.ctx.Sfx; if (s && s.chaseMusic) s.chaseMusic(false); },
  succeed() {
    const ctx = this.ctx, line = this.kind === 'storm' ? 'storm_hide' : 'chase_hide';
    this.state = 'hide'; this.age = 0; ctx.Narrator.play(line, { prio: 9 }); ctx.Sfx.chime();
    if (this.kind === 'storm') ctx.Sfx.siren(false);
    this.musicOff();
    ctx.points.add('hide_' + this.kind + '_' + Date.now(), 5, null, { icon: 'hide', color: '#ffd21a' });
  },
  allClear() {
    const ctx = this.ctx, line = this.kind === 'storm' ? 'storm_safe' : 'chase_safe';
    ctx.Narrator.play(line, { prio: 9 }); ctx.Sfx.pop(); const k = this.kind; this.clear(false); this.cool = 0;
    if (k === 'chase') this.backOff(ctx.hero.pos);
  },
  // zombies near the explorer shuffle back so a finished chase doesn't instantly restart
  backOff(p) {
    for (const z of this.ctx.infected || []) {
      const dx = z.pos.x - p.x, dz = z.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d < BACK_OFF) { const k = (d > .01 ? 1 / d : 1), nx = d > .01 ? dx * k : 1, nz = d > .01 ? dz * k : 0; z.pos.x = p.x + nx * BACK_OFF; z.pos.z = p.z + nz * BACK_OFF; z.pos.y = heightAt(z.pos.x, z.pos.z); if (z.goal) z.goal.set(z.pos.x, z.pos.z); z.wait = 3; z.fig.root.position.copy(z.pos); }
    }
  },
  down() {
    const ctx = this.ctx, kind = this.kind, line = kind === 'storm' ? 'storm_down' : 'chase_down';
    this.state = 'down'; this.age = 0; ctx.Sfx.siren(false); this.musicOff(); ctx.Sfx.thud(); ctx.ui.fade(true); ctx.Narrator.play(line, { prio: 10 });
    if (kind === 'chase') { ctx.S.infected = true; ctx.S.infectHold = (ctx.S.t || 0) + 4; }
    const tok = this.token;
    setTimeout(() => {
      // always lift the fade, even if this event was cancelled, so a stuck fade can't hide play buttons
      if (tok !== this.token) { ctx.ui.fade(false); return; }
      if (ctx.realm !== 'world' && ctx.realmOwner && ctx.realmOwner.leaveRealm) ctx.realmOwner.leaveRealm(true);
      const m = ctx.area.medic; ctx.place(m.x, m.z + 2.2, Math.PI);
      if (kind !== 'chase') ctx.S.infected = false;
      this.clear(true); setTimeout(() => ctx.ui.fade(false), 280);
    }, 900);
    this.cool = 0;
  },
  clear(silent) {
    this.token = (this.token || 0) + 1; this.state = 'idle'; this.kind = null; this.age = 0; this.storm = 0; this.hud.className = ''; document.querySelector('#vignette').classList.remove('storm');
    this.marks.forEach(m => m.g.visible = false); this.arrow.visible = false; this.lit = []; if (this.ctx.guide) this.ctx.guide.clear('danger');
    this.ctx.Sfx.siren(false); this.musicOff();
    if (this.wave) {
      for (const z of this.wave) { this.ctx.scene.remove(z.fig.root); this.ctx.infected.splice(this.ctx.infected.indexOf(z), 1); }
      this.wave = null;
    }
    for (const z of this.ctx.infected || []) { z.pursue = false; z.burstT = 0; }
    if (this.extra) { this.ctx.scene.remove(this.extra.g); this.spots = this.spots.filter(s => s !== this.extra.s); this.extra = null; }
  },
  stop() { this.clear(true); this.cool = 8; },
  // why a chase can't start right now (null = it can). Only: not started, inside, a mini-game
  // or full-screen card, or a safe zone. NOT the Geiger tool, storms, missions, closets or cooldowns.
  chaseBlock(ctx) {
    if (!ctx.started) return 'start';
    if (ctx.realm !== 'world') return 'inside';
    if (ctx.activeGame) return 'game';
    if (ctx.overlay) return 'screen';
    const p = ctx.hero.pos;
    if (zoneAt(p.x, p.z).id === 'safe' || Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 16) return 'safe';
    if (this.state !== 'idle' && this.lit.length && this.hidden(p)) return 'safe';
    return null;
  },
  nearZombie(p) {
    for (const z of this.ctx.infected || []) if (Math.hypot(p.x - z.pos.x, p.z - z.pos.z) < CHASE_R) return z;
    return null;
  },
  maybeChase(ctx) {
    if (!this.auto) return false; // test harness switch only; always on in the game
    if (this.kind === 'chase' && (this.state === 'warn' || this.state === 'active')) return false; // already chasing
    if (this.state === 'down') return false; // fading to the medic
    if (this.chaseBlock(ctx)) return false;
    if (!this.nearZombie(ctx.hero.pos)) return false;
    this.cool = 0;
    return this.start('chase');
  },
  update(dt, ctx) {
    this.t += dt;
    // zombies first: a chase starts every time, in any state (even mid-storm)
    if (this.maybeChase(ctx)) return;
    if (this.state === 'idle') {
      if (this.cool > 0) this.cool -= dt;
      if (this.auto && !this.modalBusy(ctx)) {
        this.wait -= dt;
        if (this.wait <= 0) { this.wait = STORM_GAP + Math.random() * STORM_GAP_VAR; this.start('storm'); }
      }
      return;
    }
    if (ctx.realm !== 'world' || ctx.activeGame) {
      if (this.state === 'warn' || this.state === 'active') return this.succeed();
    }
    this.age += dt; if (this.grace > 0) this.grace -= dt;
    const p = ctx.hero.pos;
    if (this.state === 'warn' || this.state === 'active') {
      const n = this.spots.reduce((b, s) => { const d = Math.hypot(p.x - s.x, p.z - s.z); return !b || d < b.d ? { s, d } : b; }, null);
      if (n && n.s !== this.goal && n.d + 1 < Math.hypot(p.x - this.goal.x, p.z - this.goal.z)) { this.goal = n.s; this.pic.src = iconURL(n.s.icon, { bg: '#ffd21a', ring: '#161616', size: 160 }); }
      if (this.kind === 'chase') {
        const where = this.inSafe(p, ctx);
        if (where === 'hide' || where === 'inside') this.succeed();
        else if (where === 'land') this.allClear();
      } else if (this.hidden(p)) this.succeed();
    }
    if (this.state === 'warn' && this.age >= WARN) { this.state = 'active'; this.age = 0; }
    if (this.kind === 'chase' && (this.state === 'warn' || this.state === 'active') && this.grace <= 0) {
      for (const z of ctx.infected) { if (Math.hypot(p.x - z.pos.x, p.z - z.pos.z) < 1.15) { this.caught += dt; if (this.caught > .45) return this.down(); } }
      if (this.age > .4) this.caught = Math.max(0, this.caught - dt);
    }
    if (this.kind === 'storm' && this.state === 'active' && this.age >= (STORM_T - WARN)) return this.down();
    if (this.state === 'hide' && this.age > 5) this.allClear();
    if (this.goal && (this.state === 'warn' || this.state === 'active' || this.state === 'hide')) {
      this.arrow.visible = false;
      if (ctx.guide) ctx.guide.set('danger', p, this.goal, { color: this.kind === 'chase' ? 0xff8a3d : 0xffd21a, icon: this.goal.icon || 'hide' });
    }
    this.marks.forEach((m, i) => { if (!m.g.visible) return; const k = .7 + .3 * Math.sin(this.t * 4 + i); m.ring.scale.set(k, 1, k); m.sp.material.opacity = .6 + .35 * Math.sin(this.t * 5 + i); });
    if (this.kind === 'storm' && (this.state === 'warn' || this.state === 'active' || this.state === 'hide')) this.storm = Math.min(1, this.storm + dt * 1.6);
    else this.storm = Math.max(0, this.storm - dt * .6);
    if (this.kind === 'storm' && (this.state === 'warn' || this.state === 'active')) {
      const gone = this.state === 'warn' ? this.age : WARN + this.age;
      this.hud.style.setProperty('--t', Math.max(0, 1 - gone / STORM_T));
    } else if (this.kind === 'chase') {
      this.hud.style.setProperty('--t', .8 + .2 * Math.sin(this.t * 5));
    }
  },
};
export default danger;
