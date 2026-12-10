// WASTELAND — a small, audio-first explorer game for kids who can't read yet. three.js r170, built like the museum.
import * as THREE from 'three';
import { loadAssets, A } from './assets.js';
import { buildTerrain, buildSky, Grass, heightAt, depthAt, zoneAt, world, RINGS, GATE_HALF, roadDist, CAMP, inRing, ringAt } from './world.js';
import { AREAS } from './areas/index.js';
import { GAMES } from './games/index.js';
import { MODES } from './modes/index.js';
import { Hero, Crew, Infected } from './actors.js';
import { SUIT, SUITS } from './figure.js';
import { Controls } from './controls.js';
import { Narrator, Sfx } from './audio.js';
import { UI } from './ui.js';
import { Voice } from './voice.js';
import { iconURL } from './icons.js';
import { Guide } from './guide.js';

const $ = s => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
const loadState = $('#loadstate'), bar = $('#loadbar i');
const step = (t, p) => { loadState.dataset.t = t; if (p !== undefined) bar.style.width = (p * 100).toFixed(0) + '%'; return new Promise(r => setTimeout(r, 0)); };

// ---------- renderer ----------
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
const MAX_DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2);
let dpr = Math.min(MAX_DPR, isMobile ? 1.35 : 1.75); renderer.setPixelRatio(dpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, .1, 450);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 72 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); resize();

const controls = new Controls(camera, canvas, $('#stick'), $('#stick-knob'));
Narrator.init(); Narrator.on((ev, id) => { if (ev === 'change') UI.caption(id); if (ev === 'ended' || ev === 'stop') UI.caption(null); });
const save = Object.assign({ write() { try { localStorage.setItem('wasteland.v1', JSON.stringify({ stars: this.stars, suit: this.suit, hunt: this.hunt, pts: this.pts, rank: this.rank, missions: this.missions, puppy: this.puppy, bunkerOpen: this.bunkerOpen, bunkerPrize: this.bunkerPrize })); } catch (e) { } } }, (() => { try { return JSON.parse(localStorage.getItem('wasteland.v1')) || {}; } catch (e) { return {}; } })());

let hero, area, grass, light, gates = [], crews = [], infected = [], thumbs = {}, activeGame = null, started = false;
const S = { zone: 'safe', saidZone: {}, warned: {}, okSaid: {}, near: {}, infected: false, exposure: 0, remind: 0, zombieSaid: -1e9, safeSaid: -1e9, depth: 0, t: 0, nearWard: false };

// game context shared with mini-games
const ctx = {
  scene, Narrator, Sfx, ui: UI, save, get hero() { return hero; }, voice: Voice, heightAt, world,
  gameEnded(g) { if (activeGame === g) activeGame = null; S.near[g.id] = true; },
  makeCrew: (o) => crews.push(new Crew(scene, o)),
  get started() { return started; }, get activeGame() { return activeGame; }, get area() { return area; }, get overlay() { return overlayOpen(); },
  travel: (x, z) => api.travel(x, z),
  get camera() { return camera; }, controls, get light() { return light; }, get grass() { return grass; }, get thumbs() { return thumbs; }, S, get api() { return api; }, get GAMES() { return GAMES; }, get infected() { return infected; }, get crews() { return crews; }, get hunt() { return MODES.find(m => m.id === 'hunt'); },
  // realms: 'world' (open wasteland) or a mode's own place far away (building interiors, the deep dark grass)
  realm: 'world', realmOwner: null,
  setOutdoors(v) {
    if (!v && !realmHidden) {
      realmHidden = { list: [], bg: scene.background };
      const keep = new Set([hero.fig.root, light.sun.target, ...grass.tiles.map(t => t.im)]);
      for (const o of scene.children) if (o.visible && !o.isLight && !keep.has(o) && !o.userData.keep) { o.visible = false; realmHidden.list.push(o); }
    } else if (v && realmHidden) { realmHidden.list.forEach(o => o.visible = true); scene.background = realmHidden.bg; realmHidden = null; }
  },
  place(x, z, heading) { hero.place(x, z, heading); controls.snapBehind(heading); grass.update(0, hero.pos); controls.update(1, hero); updateSun(); },
};
let realmHidden = null;
const overlayOpen = () => UI.wardrobeOpen() || $('#mapov').classList.contains('on') || MODES.some(m => m.isOpen && m.isOpen()) || !!(document.querySelector('#labov.on, #wordov.on, #gcountov.on, #ffnum.on'));

async function build() {
  await step('Loading', 0);
  await loadAssets(renderer, p => step('Loading', p * .7));
  light = buildSky(scene, renderer, isMobile);
  buildTerrain(scene);
  await step('Building', .74);
  area = AREAS[0].build(scene, ctx); gates = area.gates;
  for (const a of AREAS.slice(1)) a.build(scene, ctx);
  grass = new Grass(scene, { perTile: Q.get('grass') ? +Q.get('grass') : isMobile ? 650 : 1100, tile: 26, mask: grassMask });
  await step('People', .8);
  hero = new Hero(scene); hero.place(area.spawn.x, area.spawn.z, area.spawn.yaw);
  for (const r of RINGS) { const c = new Crew(scene, { x: r.gate[0] - GATE_HALF - 1.7, z: r.gate[1] + 1.4, face: .4, ring: r }); crews.push(c); }
  for (const g of gates) g.open(false);
  for (const p of [{ x: -64, z: 20, roam: 8 }, { x: -76, z: 32, roam: 4 }, { x: -6, z: 4, roam: 7 }, { x: 8, z: -14, roam: 4 }, { x: 56, z: 28, roam: 5 }]) infected.push(new Infected(scene, p));
  for (const g of GAMES) g.build(ctx);
  ctx.makeCrew({ x: -19.2, z: 93.6, face: Math.PI * .35, color: 0x7ec8c4, vet: true });
  for (const m of MODES) m.build(ctx);
  Guide.build(ctx);
  await step('Suits', .86);
  photoBooth();
  UI.init(api); UI.buildWardrobe(thumbs);
  wear(save.suit && SUIT[save.suit] && SUIT[save.suit].level <= 1 ? save.suit : 'D', true);
  await step('Map', .92);
  UI.buildMap(aerialMap(), 125, RINGS, area.places, GAMES);
  for (const m of MODES) m.ready && m.ready(ctx);
  controls.snapBehind(hero.heading);
  grass.update(0, hero.pos); controls.update(1, hero); updateSun();
  try { renderer.compile(scene, camera); } catch (e) { }
  await step('Ready', 1);
  $('#enter').disabled = false; $('#intro').classList.add('ready');
  Voice.init({ hint: () => { const h = MODES.find(m => m.id === 'hunt'); h && h.hint(false); }, hunt: () => { const h = MODES.find(m => m.id === 'hunt'); h && h.menu(); }, map: () => api.openMap(), suit: () => api.openWardrobe(), play: () => UI._act && UI._act(), stop: () => UI._exit && UI._exit() });
  if (!Voice.supported) $('#micbtn').remove(); else $('#micbtn').onclick = () => Voice.toggle($('#micbtn'));
  window.__ready = true;
  requestAnimationFrame(loop);
}

function grassMask(x, z) {
  if (x > 1000) return 0; if (x < -1000) return ctx.deepMask ? ctx.deepMask(x, z) : 0;
  if (roadDist(x, z) < 3.4) return 0;
  if (area && area.closets.some(c => Math.hypot(x - c.x, z - c.z) < 2.2)) return 0;
  const dc = Math.hypot(x - CAMP.x, z - CAMP.z); if (dc < 15) return .2;
  for (const c of world.colliders) {
    if (c.type !== 'b') continue; const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue;
    const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c; if (Math.abs(lx) < c.hw && Math.abs(lz) < c.hd) return 0;
  }
  return 1 - depthAt(x, z) * .55;
}

// ---------- suit thumbnails: photograph the real hero in each suit ----------
function photoBooth() {
  const booth = new THREE.Scene(); booth.environment = A.env; booth.background = new THREE.Color(0xd9d2c0);
  const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(1, 2, 3); booth.add(l, new THREE.HemisphereLight(0xffffff, 0x8a7a60, .8));
  const f = hero.fig, parent = f.root.parent, pos = f.root.position.clone(), rot = f.root.rotation.y; booth.add(f.root); f.root.position.set(0, 0, 0); f.root.rotation.y = .35;
  for (let i = 0; i < 20; i++) f.update(1 / 30, 0, {});
  const cam = new THREE.PerspectiveCamera(26, 3 / 4, .1, 20); cam.position.set(0, .7, 3.1); cam.lookAt(0, .62, 0);
  const W = 192, H = 256, out = document.createElement('canvas'); out.width = W; out.height = H; const c2 = out.getContext('2d');
  const size = new THREE.Vector2(); renderer.getSize(size); const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = false;
  for (const s of SUITS) { f.dress(s.id); renderer.render(booth, cam); c2.clearRect(0, 0, W, H); c2.drawImage(renderer.domElement, 0, 0, W, H); thumbs[s.id] = out.toDataURL('image/jpeg', .85); }
  renderer.shadowMap.enabled = true; renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); resize();
  parent.add(f.root); f.root.position.copy(pos); f.root.rotation.y = rot;
}
// ---------- aerial picture map: a real top-down photo of the world ----------
function aerialMap() {
  const E = 125, cam = new THREE.OrthographicCamera(-E, E, E, -E, 1, 400); cam.position.set(0, 200, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  const N = 640, out = document.createElement('canvas'); out.width = out.height = N; const c2 = out.getContext('2d');
  const size = new THREE.Vector2(); renderer.getSize(size); const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(N, N, false);
  const fog = scene.fog; scene.fog = null; const vis = [hero.fig.root, ...crews.map(c => c.fig.root), ...infected.map(i => i.fig.root)]; vis.forEach(o => o.visible = false);
  const bg = scene.background; scene.background = new THREE.Color(0x9a8f78); light.sun.shadow.camera.left = -130; light.sun.shadow.camera.right = 130; light.sun.shadow.camera.top = 130; light.sun.shadow.camera.bottom = -130; light.sun.shadow.camera.updateProjectionMatrix(); light.sun.position.set(-40, 120, 30); light.sun.target.position.set(0, 0, 0); light.sun.target.updateMatrixWorld();
  renderer.render(scene, cam); c2.drawImage(renderer.domElement, 0, 0, N, N);
  c2.fillStyle = 'rgba(40,30,15,.12)'; c2.fillRect(0, 0, N, N);
  scene.fog = fog; scene.background = bg; vis.forEach(o => o.visible = true);
  const R = isMobile ? 22 : 30, sc = light.sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix();
  renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); resize();
  return out.toDataURL('image/jpeg', .82);
}
function updateSun() { const p = hero.pos; light.sun.position.set(p.x - 30, p.y + 60, p.z + 25); light.sun.target.position.set(p.x, p.y, p.z); light.sun.target.updateMatrixWorld(); }

// ---------- actions ----------
function nearWardrobe() { return area.wardrobes.some(w => Math.hypot(hero.pos.x - w.x, hero.pos.z - w.z) < w.r); }
function wear(id, silent) {
  if (!SUIT[id]) id = 'D';
  ctx.lastSuit = id;
  hero.wear(id);
  save.suit = id; save.write();
  UI.setSuitBadge(thumbs[id] || thumbs.D, SUIT[id].icon); UI.markWorn(id);
  if (!silent) { Sfx.zip(); Narrator.play('suit_' + id, { prio: 5 }); }
}
function wearLastSuit(line) {
  const id = ctx.lastSuit && SUIT[ctx.lastSuit] ? ctx.lastSuit : (save.suit && SUIT[save.suit] ? save.suit : 'D');
  wear(id, true); if (line) Narrator.play(line, { prio: 5 }); Sfx.zip();
}
ctx.wearLastSuit = wearLastSuit; ctx.wearSuit = (id, silent) => wear(id, silent);
const api = {
  wear(id) { if (!nearWardrobe()) { UI.closeWardrobe(); Narrator.play('suit_far', { prio: 5 }); return; } wear(id); setTimeout(() => UI.closeWardrobe(), 700); },
  wearLastSuit,
  openWardrobe() { if (activeGame) return; MODES.forEach(m => m.closeMenu && m.closeMenu()); if (!nearWardrobe()) { Narrator.play('suit_far', { prio: 5 }); UI.flash('hanger', '#f4d21b'); return; } UI.openWardrobe(hero.suit); Narrator.play('wardrobe', { prio: 3 }); },
  openMap() { if (activeGame) activeGame.stop(ctx, true); MODES.forEach(m => m.closeMenu && m.closeMenu()); UI.openMap(hero.pos); Narrator.play('map_open', { prio: 3 }); },
  replay() { Narrator.replay(); },
  // glide to a place; restricted places stop at the gate you still need a better suit for
  travel(x, z, what) {
    UI.closeMap(); let tx = x, tz = z, face = null;
    if (ctx.realm !== 'world' && ctx.realmOwner) ctx.realmOwner.leaveRealm(true);
    
    for (const r of RINGS) if (inRing(r, x, z) && hero.level < r.level && !inRing(r, hero.pos.x, hero.pos.z)) { tx = r.gate[0] - 2; tz = r.gate[1] + 7; face = Math.PI; break; }
    // already inside a deeper ring and target outside: fine (walk-out is always allowed)
    UI.fade(true); Sfx.whir();
    setTimeout(() => { hero.place(tx, tz, face ?? Math.atan2(-tx, -tz + 0.0001)); controls.snapBehind(hero.heading); S.zoneCheck = true; for (const k in S.warned) S.warned[k] = -1e9; grass.update(0, hero.pos); setTimeout(() => UI.fade(false), 120); }, 450);
  },
};
UI.api = api;

// ---------- main loop ----------
const clock = new THREE.Clock(); let fpsAcc = 0, fpsN = 0, fpsT = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, clock.getDelta()); S.t += dt;
  const overlay = overlayOpen() || !started;
  controls.enabled = !overlay;
  const w = ctx.autoWalk ? autoWish(dt) : controls.wish();
  hero.update(dt, overlay ? 0 : w.x, overlay ? 0 : w.z, Sfx);
  controls.update(dt, hero);
  grass.update(dt, hero.pos); updateSun();
  for (const g of gates) g.update(dt);
  zones(dt); closets(dt); people(dt); games(dt);
  for (const m of MODES) m.update(dt, ctx);
  if (ctx.guide) ctx.guide.present(dt, ctx);
  renderer.render(scene, camera);
  // adaptive resolution for phones
  fpsAcc += dt; fpsN++; fpsT += dt;
  if (fpsT > 2.5) { const fps = fpsN / fpsAcc; window.__fps = fps; if (fps < 38 && dpr > 1) { dpr = Math.max(1, dpr - .2); renderer.setPixelRatio(dpr); resize(); } else if (fps > 57 && dpr < MAX_DPR - .01 && isMobile) { dpr = Math.min(MAX_DPR, dpr + .1); renderer.setPixelRatio(dpr); resize(); } fpsAcc = fpsN = fpsT = 0; }
}

// auto-walk: a tap on a door or a lab station walks the explorer there (any joystick push cancels it)
function autoWish(dt) {
  const a = ctx.autoWalk; a.t = (a.t || 0) + dt;
  const dx = a.x - hero.pos.x, dz = a.z - hero.pos.z, d = Math.hypot(dx, dz);
  if (a.best == null || d < a.best - .05) { a.best = d; a.still = 0; } else a.still = (a.still || 0) + dt;
  const pushed = Math.hypot(controls.move.x, controls.move.y) > .25;
  if (pushed) { ctx.autoWalk = null; return controls.wish(); }
  if (d < (a.r || .45) || a.t > (a.max || 8) || a.still > 1.2) { ctx.autoWalk = null; if (a.done) a.done(d); return { x: 0, z: 0 }; }
  const sp = Math.min(controls.maxSpeed, a.speed || 2.6) * Math.min(1, .35 + d);
  return { x: dx / d * sp, z: dz / d * sp };
}
ctx.walkTo = (x, z, done, opt = {}) => { ctx.autoWalk = { x, z, done, ...opt }; };

function zones(dt) {
  if (ctx.realm !== 'world') { UI.bubble(false); if (ctx.guide) ctx.guide.clear('closet'); return; }
  const p = hero.pos, z = zoneAt(p.x, p.z);
  // atmosphere: deeper = foggier, greener, darker, a low hum under the wind
  const dp = depthAt(p.x, p.z); S.depth += (dp - S.depth) * (1 - Math.exp(-dt * 1.2)); const k = S.depth;
  scene.fog.density = .0085 + k * .028; scene.fog.color.setRGB(.706 - k * .2, .702 - k * .17, .671 - k * .2);
  light.sun.intensity = 1.7 - k * .85; light.hemi.intensity = .55 - k * .2; scene.backgroundIntensity = .75 - k * .4; scene.environmentIntensity = .75 - k * .3;
  Sfx.setAmbience(.22 - k * .08, k * .5); if (k > .35 && Math.random() < dt * .05 * k) Sfx.creak();
  UI.setZone(z.id === 'safe' ? '#7fcf5a' : RINGS.find(r => r.id === z.id).color, k, S.infected);
  if (z.id !== S.zone) { if (z.id !== 'safe' && !S.saidZone[z.id] && started) { S.saidZone[z.id] = true; Narrator.play('zone_' + z.id, { prio: 2, queue: true }); } S.zone = z.id; }
  // gates + crew
  let bubble = null;
  RINGS.forEach((r, i) => {
    const g = gates[i], crew = crews[i], dg = Math.hypot(p.x - r.gate[0], p.z - r.gate[1]), inside = inRing(r, p.x, p.z);
    if (dg < 8) {
      if (inside || hero.level >= r.level) {
        if (!g.isOpen) { g.open(true); g.isOpen = true; Sfx.whir(); }
        if (!inside && !S.okSaid[r.id] && started) { S.okSaid[r.id] = true; Narrator.play('crew_ok_' + r.id, { prio: 4 }); }
      } else {
        if (g.isOpen !== false) { g.open(false); g.isOpen = false; }
        crew.warn(p);
        if (S.t - (S.warned[r.id] ?? -1e9) > 14 && started) { S.warned[r.id] = S.t; Narrator.play('crew_need_' + r.id, { prio: 6 }); }
        bubble = { crew, r };
      }
    } else if (dg > 14) { S.okSaid[r.id] = false; if (dg > 20) S.warned[r.id] = -1e9; if (g.isOpen) { g.open(false); g.isOpen = false; } }
  });
  if (bubble) {
    const v = new THREE.Vector3().copy(bubble.crew.pos).add(new THREE.Vector3(0, 2.25, 0)).project(camera);
    UI.bubble(v.z < 1, (v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight, thumbs[bubble.r.id], bubble.r.color);
    const c = (area.closets || []).find(cl => cl.ring === bubble.r);
    if (c && ctx.guide) ctx.guide.set('closet', p, c.front || c.inside, { color: 0xf4d21b, icon: 'hanger' });
  } else { UI.bubble(false); if (ctx.guide) ctx.guide.clear('closet'); }
}

// changing closets at the front of each area: walk inside and you change into the suit that area needs
function closets(dt) {
  if (!started || activeGame || ctx.realm !== 'world') return;
  const p = hero.pos;
  for (const c of area.closets) {
    const din = Math.hypot(p.x - c.inside.x, p.z - c.inside.z);
    if (din < 1.25 && !S.inCloset) {
      S.inCloset = c.ring.id;
      if (hero.level < c.ring.level) {
        UI.fade(true); Sfx.zip();
        setTimeout(() => { wear(c.ring.id, true); setTimeout(() => UI.fade(false), 150); Sfx.zip(); }, 380);
        Narrator.play('closet_' + c.ring.id, { prio: 6 });
      } else Narrator.play('closet_ok', { prio: 4 });
    } else if (din > 2.6 && S.inCloset === c.ring.id) S.inCloset = null;
    c.glow.material.emissiveIntensity = hero.level < c.ring.level ? 2 + Math.sin(S.t * 4) : 1.2;
  }
}

function people(dt) {
  const p = hero.pos, chasing = ctx.danger && ctx.danger.kind === 'chase' && ctx.danger.state !== 'idle';
  if (ctx.realm === 'world') {
    for (const c of crews) { const d = c.pos.distanceTo(camera.position); c.fig.root.visible = d < 60; if (d < 60) c.update(dt, p); }
  }
  let closest = 1e9;
  if (ctx.realm === 'world') {
    for (const z of infected) {
      const d = z.pos.distanceTo(camera.position); z.fig.root.visible = d < 48;
      if (d > 48 && !z.pursue) continue;
      const hd = z.update(dt, p); closest = Math.min(closest, hd);
    }
  }
  if (ctx.realm === 'world') updateTalkBubbles();
  if (!started) return;
  if (ctx.realm !== 'world') return;
  if (closest < 16 && S.t - S.zombieSaid > 180) { S.zombieSaid = S.t; Narrator.play('zombie_near', { prio: 2, queue: true }); }
  if (closest < 2.8 && !chasing) {
    if (hero.level >= 3) { if (S.t - S.safeSaid > 60) { S.safeSaid = S.t; Narrator.play('safe_suit', { prio: 4 }); } }
    else if (!S.infected) { S.exposure += dt; if (S.exposure > 1.2) { S.infected = true; S.remind = 0; Narrator.play('infected', { prio: 7 }); Sfx.tone(220, .8, { g: .12, slide: .5 }); } }
  } else if (!chasing) S.exposure = Math.max(0, S.exposure - dt * .5);
  if (S.infected) {
    if ((S.infectHold || 0) > S.t) return;
    S.remind += dt; if (S.remind > 45) { S.remind = 0; Narrator.play('infected_remind', { prio: 3 }); }
    const m = area.medic; if (Math.hypot(p.x - m.x, p.z - m.z) < m.r) { S.infected = false; Narrator.play('cured', { prio: 7 }); Sfx.chime(); UI.celebrate(); }
  }
}

function everyone() {
  const list = crews.slice();
  const ind = MODES.find(m => m.id === 'indoors');
  if (ctx.realm !== 'world' && ind && ind.crew && ind.crew.fig.root.visible) list.push(ind.crew);
  return list;
}
function updateTalkBubbles() {
  const talking = everyone().find(c => c.talkT > 0 && c.fig.root.visible);
  if (!talking) { UI.talkBub(false); return; }
  const v = new THREE.Vector3().copy(talking.pos).add(new THREE.Vector3(0, 2.15, 0)).project(camera);
  UI.talkBub(v.z < 1, (v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight);
}
function tryTalk(sx, sy) {
  if (!started || overlayOpen() || activeGame) return false;
  // tap the open bunker door -> walk in (a close hit on the door wins over the word sign nearby)
  const bun = GAMES.find(g => g.id === 'bunker');
  if (bun && bun.tryTap && bun.tryTap(sx, sy, camera, 70)) return true;
  const words = MODES.find(m => m.id === 'words');
  if (words && words.tryTap(sx, sy)) return true;
  if (bun && bun.tryTap && bun.tryTap(sx, sy, camera)) return true;
  const dx = GAMES.find(g => g.id === 'drexlab');
  if (dx && dx.tryTap && dx.tryTap(sx, sy, camera)) return true;
  // puppy tap-to-start / resume
  const pup = MODES.find(m => m.id === 'puppy');
  if (pup && ctx.realm === 'world' && (pup.state === 'wait' || pup.state === 'seek')) {
    const pr = pup.root.position, v = new THREE.Vector3(pr.x, pr.y + 1.2, pr.z).project(camera);
    if (v.z < 1) {
      const px = (v.x * .5 + .5) * innerWidth, py = (-v.y * .5 + .5) * innerHeight;
      const pd = Math.hypot(hero.pos.x - pr.x, hero.pos.z - pr.z);
      if (pd < 18 && Math.hypot(sx - px, sy - py) < 96 + Math.max(0, 8 - pd) * 8) { pup.tryStart(true) || (pup.state === 'seek' ? true : false); if (pup.state !== 'wait') return true; }
    }
  }
  let best = null, bd = 1e9;
  const tmp = new THREE.Vector3();
  for (const c of everyone()) {
    if (!c.fig.root.visible) continue;
    const d = Math.hypot(hero.pos.x - c.pos.x, hero.pos.z - c.pos.z);
    if (d > 18) continue;
    tmp.copy(c.pos).add(new THREE.Vector3(0, 1.55, 0)).project(camera);
    if (tmp.z > 1) continue;
    const px = (tmp.x * .5 + .5) * innerWidth, py = (-tmp.y * .5 + .5) * innerHeight;
    const hit = Math.hypot(sx - px, sy - py), r = 90 + Math.max(0, 8 - d) * 8;
    if (hit < r && hit < bd) { bd = hit; best = c; }
  }
  if (!best) return false; best.talk(ctx); return true;
}

function games(dt) {
  const p = hero.pos;
  for (const g of GAMES) g.update(dt, ctx);
  if (activeGame || !started) return;
  let offer = null;
  for (const g of GAMES) {
    const d = Math.hypot(p.x - g.pos.x, p.z - g.pos.z);
    if (d < g.radius) {
      offer = g;
      if (!S.near[g.id]) { S.near[g.id] = true; if (g.soon) g.start(ctx); else Narrator.play(g.narrFor ? g.narrFor(ctx) : g.narr, { prio: 3 }); }
    } else if (d > g.radius + 4) S.near[g.id] = false;
  }
  const hunt = MODES.find(m => m.id === 'hunt');
  const nearHunt = hunt && Math.hypot(p.x + 3.5, p.z - 83.5) < 3.2;
  const ward = nearWardrobe();
  const play = (fn) => () => { Narrator.unlock(); Sfx.unlock(); if (activeGame) return; UI.clearAction(); fn(); };
  const alt = offer && !offer.soon && offer.action ? offer.action(ctx) : null;
  if (alt) UI.setAction({ icon: alt.icon, color: alt.color, onTap: play(alt.onTap) });
  else if (offer && !offer.soon) UI.setAction({ icon: 'play', color: offer.color, onTap: play(() => { if (offer.start(ctx)) activeGame = offer; }) });
  else if (nearHunt) UI.setAction({ icon: 'magnifier', color: '#ff8a3d', onTap: play(() => hunt.menu()) });
  else if (ward) { UI.setAction({ icon: 'hanger', color: '#f4d21b', onTap: play(() => api.openWardrobe()) }); if (!S.nearWard) { S.nearWard = true; $('#suitbtn').classList.add('pulse'); } }
  else { UI.clearAction(); if (S.nearWard) { S.nearWard = false; $('#suitbtn').classList.remove('pulse'); } }
}

// ---------- start ----------
controls.onWorldTap = (x, y) => tryTalk(x, y);
$('#enter').addEventListener('click', () => {
  Narrator.unlock(); Sfx.unlock(); started = true;
  $('#intro').classList.add('gone'); setTimeout(() => $('#intro').remove(), 900);
  setTimeout(() => { Narrator.play('welcome', { prio: 2 }); for (const m of MODES) m.enter && m.enter(ctx); }, 400);
});
build().catch(e => { console.error(e); loadState.dataset.t = 'Error: ' + e.message; });

// test hooks (headless screenshots)
window.__game = {
  get hero() { return hero; }, controls, camera, scene, UI, api, GAMES, S, get crews() { return crews; }, get infected() { return infected; },
  teleport(x, z, h = 0) { hero.place(x, z, h); controls.snapBehind(h); grass.update(0, hero.pos); },
  wear: (id) => wear(id, true), wearLastSuit, start() { $('#enter').click(); },
  tapPlay() { if (UI._act) UI._act(); },
  // deterministic stepping for headless tests (same as one loop frame, minus rendering); w = {x,z} joystick wish or null
  step(n = 1, dt = 0.05, w = null) { for (let i = 0; i < n; i++) { const ov = overlayOpen(); const v = w ? w : ctx.autoWalk ? autoWish(dt) : { x: 0, z: 0 }; hero.update(dt, ov ? 0 : v.x, ov ? 0 : v.z, Sfx); controls.update(dt, hero); zones(dt); closets(dt); people(dt); games(dt); for (const m of MODES) m.update(dt, ctx); } return { x: hero.pos.x, z: hero.pos.z, realm: ctx.realm }; },
  pump(dt = 0.05) { people(dt); games(dt); zones(dt); for (const z of infected) z.update(dt, hero.pos); if (ctx.guide) ctx.guide.present(dt, ctx); },
  talkTo(who) { const list = crews.slice(); const ind = MODES.find(m => m.id === 'indoors'); if (ind && ind.crew) list.push(ind.crew); const c = typeof who === 'string' ? list.find(x => who === 'medic' ? x.medic : who === 'vet' ? x.vet : who === 'indoor' ? x.indoor : x.ring && x.ring.id === who) : who; return c ? c.talk(ctx) : null; },
  startGame(id) { const g = GAMES.find(g => g.id === id); if (g.start(ctx)) activeGame = g; return g; },
  get active() { return activeGame; }, MODES, get hunt() { return MODES.find(m => m.id === 'hunt'); }, get indoors() { return MODES.find(m => m.id === 'indoors'); }, get deep() { return MODES.find(m => m.id === 'deep'); }, get danger() { return MODES.find(m => m.id === 'danger'); }, get puppy() { return MODES.find(m => m.id === 'puppy'); }, get ranks() { return MODES.find(m => m.id === 'ranks'); }, get daynight() { return MODES.find(m => m.id === 'daynight'); }, get guide() { return ctx.guide; }, ctx, get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, dpr: renderer.getPixelRatio() }; }, dig() { activeGame && activeGame.dig && activeGame.dig(ctx); },
};
