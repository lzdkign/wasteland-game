// The bunker's walk-in home: a warm Cold War room that's both homey and a little cool.
// Built far away (x ~ 4000) like other interiors. After a Bunker Buttons win the steel door
// stays open; walking in fades you here. Safe house for storms and chases.
import * as THREE from 'three';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { makePickup, glowSprite } from '../pickups.js';
import { bindPress } from '../ui.js';
import { picto } from '../icons.js';

export const ROOM_AT = { x: 4000, z: 0 };
const W = 15, D = 11, H = 3.15, X0 = ROOM_AT.x, Z0 = ROOM_AT.z;

function drawing(kind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#f4ecd4'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#c9b896'; c.lineWidth = 10; c.strokeRect(8, 8, 240, 240);
  c.fillStyle = '#161616'; c.font = 'bold 28px system-ui, sans-serif'; c.textAlign = 'center';
  if (kind === 'sun') {
    c.fillStyle = '#f2c318'; c.beginPath(); c.arc(128, 110, 36, 0, 7); c.fill();
    c.strokeStyle = '#f2c318'; c.lineWidth = 6;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(128 + Math.cos(a) * 50, 110 + Math.sin(a) * 50); c.lineTo(128 + Math.cos(a) * 70, 110 + Math.sin(a) * 70); c.stroke(); }
    c.fillStyle = '#3d8a2a'; c.fillRect(20, 170, 216, 50);
  } else if (kind === 'dog') {
    c.fillStyle = '#c9a06a'; c.beginPath(); c.ellipse(128, 150, 70, 50, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(80, 90, 28, 0, 7); c.arc(176, 90, 28, 0, 7); c.fill();
    c.fillStyle = '#161616'; c.beginPath(); c.arc(110, 140, 8, 0, 7); c.arc(146, 140, 8, 0, 7); c.fill();
  } else if (kind === 'star') {
    c.fillStyle = '#f2c318'; c.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, r = i % 2 ? 36 : 80; const x = 128 + Math.cos(a) * (i % 1 === 0 ? 80 : 36); }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; const x = 128 + Math.cos(a) * 80, y = 128 + Math.sin(a) * 80; i ? c.lineTo(x, y) : c.moveTo(x, y); const b = a + Math.PI / 5; c.lineTo(128 + Math.cos(b) * 36, 128 + Math.sin(b) * 36); }
    c.closePath(); c.fill();
  } else {
    // little explorer in a suit
    c.fillStyle = '#f4d21b'; c.beginPath(); c.arc(128, 88, 28, 0, 7); c.fill();
    c.fillStyle = '#c5a963'; c.fillRect(96, 118, 64, 90);
    c.fillStyle = '#4aa0e8'; c.fillRect(88, 200, 32, 14); c.fillRect(136, 200, 32, 14);
    c.fillStyle = '#161616'; c.font = 'bold 22px system-ui'; c.fillText('HI!', 128, 240);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function tvCanvas() {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 200; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return { cv, c, tex, paint(t) {
    const g = c.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#87c8ff'); g.addColorStop(1, '#7fcf5a'); c.fillStyle = g; c.fillRect(0, 0, 320, 200);
    c.fillStyle = '#f2c318'; c.beginPath(); c.arc(260, 40, 18, 0, 7); c.fill();
    // bouncing clouds
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (const [bx, by, br, sp] of [[40, 40, 22, .3], [150, 28, 16, .5], [90, 50, 14, .4]]) {
      const x = bx + Math.sin(t * sp) * 16;
      c.beginPath(); c.arc(x, by, br, 0, 7); c.arc(x + br, by + 4, br * .7, 0, 7); c.arc(x - br, by + 4, br * .7, 0, 7); c.fill();
    }
    // little yellow hazmat friend waving
    const wx = 160 + Math.sin(t * 1.4) * 8, wy = 128 + Math.sin(t * 2.2) * 3;
    c.fillStyle = '#f4d21b'; c.beginPath(); c.arc(wx, wy - 36, 22, 0, 7); c.fill(); // helmet
    c.fillStyle = 'rgba(180,230,255,.7)'; c.beginPath(); c.arc(wx, wy - 36, 14, 0, 7); c.fill(); // visor
    c.fillStyle = '#e8c030'; c.fillRect(wx - 18, wy - 16, 36, 44);
    c.fillStyle = '#161616'; c.fillRect(wx - 14, wy + 28, 12, 18); c.fillRect(wx + 2, wy + 28, 12, 18);
    const arm = Math.sin(t * 6) * .8;
    c.strokeStyle = '#e8c030'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(wx - 18, wy - 8); c.lineTo(wx - 36, wy - 8 + arm * 6); c.stroke();
    c.beginPath(); c.moveTo(wx + 18, wy - 8); c.lineTo(wx + 38, wy - 28 - arm * 16); c.stroke(); // waving arm
    c.fillStyle = '#fff'; c.font = 'bold 18px system-ui'; c.textAlign = 'center'; c.fillText('HAZMAT TV', 160, 190);
    tex.needsUpdate = true;
  } };
}

export function buildBunkerRoom(ctx) {
  const group = new THREE.Group(); group.position.set(X0, 0, Z0); group.visible = false; group.userData.keep = true;
  ctx.scene.add(group);
  const colliders = [], lights = [];
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m;
  };
  const box = (w, h, d, mat, x, y, z, ry = 0) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry, 0);
  const cyl = (rt, rb, h, mat, x, y, z, seg = 12) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
  const col = (x, z, r) => { colliders.push({ x: X0 + x, z: Z0 + z, r }); };

  // floor, walls, ceiling
  const floor = add(new THREE.PlaneGeometry(W, D), M.concrete(0xb7a894), 0, 0, 0, -Math.PI / 2, 0, 0, false);
  // warm rug
  const rug = add(new THREE.PlaneGeometry(6.2, 4.2), M.paint(0x8a3a32, .9), 0.4, 0.02, 0.2, -Math.PI / 2, 0, 0, false);
  const wallM = M.concrete(0xc4b7a0), ceilM = M.paint(0xefe4cc, .9);
  box(W, H, .28, wallM, 0, H / 2, -D / 2); // south (entry wall)
  box(W, H, .28, wallM, 0, H / 2, D / 2);
  box(.28, H, D, wallM, -W / 2, H / 2, 0);
  box(.28, H, D, wallM, W / 2, H / 2, 0);
  add(new THREE.PlaneGeometry(W, D), ceilM, 0, H, 0, Math.PI / 2, 0, 0, false);
  // doorway hole on the south wall: a dark recess + warm rim
  box(1.7, 2.2, .32, M.paint(0x1a140c, .9), 0, 1.15, -D / 2 + 0.02, 0);
  const entry = { x: X0, z: Z0 - D / 2 + 1.15, heading: 0 };

  // lamps
  for (const [lx, lz] of [[-4.2, -2.4], [4.2, -2.4], [-3.2, 3.2], [3.4, 3.2], [0, 0.2]]) {
    cyl(.16, .2, .08, M.paint(0xe8d9a8, .5), lx, H - 0.08, lz, 16);
    const bulb = cyl(.07, .07, .06, M.emissive(0xffe1a8, 2.2), lx, H - 0.16, lz, 12);
    lights.push({ x: lx, y: 2.4, z: lz, color: 0xffd9a8, flick: false });
  }

  // ---- west: bunks + wardrobe ----
  const wood = M.paint(0x8a5a32, .8), quilt = M.paint(0x3d6a8a, .85), quilt2 = M.paint(0xc45a4a, .85), pillow = M.paint(0xf0e6d0, .7);
  function bunk(x, z, ry, qcol) {
    box(2.2, .4, 1.05, wood, x, 0.35, z, ry);
    box(2.05, .12, .95, qcol, x, 0.62, z, ry);
    box(.55, .16, .4, pillow, x + (ry ? 0 : -.7), 0.78, z + (ry ? -.25 : 0), ry);
    box(.08, .95, 1.05, wood, x + (ry ? .55 : 1.05), 0.9, z, ry); // post
    col(x, z, .85);
  }
  bunk(-5.2, -2.6, 0, quilt); bunk(-5.2, -1.1, 0, quilt2);
  // wardrobe
  box(1.1, 2.2, .55, wood, -5.6, 1.1, 1.2, 0);
  box(.02, 1.9, .02, M.metal(0xc9a44a, .4), -5.15, 1.1, 1.45);
  col(-5.6, 1.2, .55);
  const pjSpot = { x: X0 - 5.6, z: Z0 + 1.2, r: 1.6, act: 'pj' };
  const sleepSpot = { x: X0 - 5.2, z: Z0 - 1.8, r: 1.8, act: 'sleep' };

  // ---- east: kitchen ----
  box(3.4, .9, .85, M.paint(0x6a5340, .8), 5.4, 0.45, -2.4);
  box(3.4, .08, .9, M.paint(0x3a322c, .5), 5.4, 0.92, -2.4);
  cyl(.13, .16, .28, M.metal(0xc0c4c8, .2), 4.5, 1.16, -2.4, 16); // kettle
  box(.18, .04, .18, M.metal(0xc0c4c8, .2), 4.5, 1.32, -2.4);
  // cans
  for (const [cx, cz, colr] of [[5.2, -2.15, 0xd8392c], [5.5, -2.5, 0xe8b81c], [5.8, -2.2, 0x2f8a3a]]) {
    cyl(.09, .09, .18, M.paint(colr, .5), cx, 1.05, cz, 10);
  }
  // shelves
  box(3.2, .08, .4, wood, 5.5, 1.6, -2.85);
  box(3.2, .08, .4, wood, 5.5, 2.15, -2.85);
  for (let i = 0; i < 6; i++) cyl(.08, .08, .16, M.paint(i % 2 ? 0x8a4aad : 0xc9a06a, .6), 4.3 + i * 0.38, 1.72, -2.85, 8);
  col(5.4, -2.4, 1.1);
  const eatSpot = { x: X0 + 5.0, z: Z0 - 1.6, r: 2.0, act: 'eat' };

  // table + board game (center)
  box(1.8, .08, 1.1, wood, 0.2, 0.74, -0.2);
  for (const [lx, lz] of [[-0.7, -0.55], [0.7, -0.55], [-0.7, 0.15], [0.7, 0.15]]) cyl(.06, .07, .74, wood, 0.2 + lx, 0.37, -0.2 + lz, 8);
  box(0.7, .02, 0.7, M.paint(0xf0e6d0, .7), 0.2, 0.8, -0.2);
  // me-eple dots
  for (const [sx, sz, c] of [[-0.12, -0.12, 0xd8392c], [0.1, 0.08, 0x2f78d8], [0.15, -0.16, 0x2fa84a]]) {
    cyl(.05, .05, .04, M.paint(c, .5), 0.2 + sx, 0.84, -0.2 + sz, 8);
  }
  col(0.2, -0.2, .85);
  // second eat radius at the table
  const tableSpot = { x: X0 + 0.2, z: Z0 - 0.2, r: 1.6, act: 'eat' };

  // ---- couch + Hazmat TV (north-east) ----
  box(2.6, .45, 0.95, M.paint(0x4a3a2c, .85), 3.3, 0.32, 3.4);
  box(2.6, .35, 0.3, M.paint(0x5a4a3a, .85), 3.3, 0.7, 3.75);
  box(0.28, .55, 0.95, M.paint(0x4a3a2c, .85), 2.1, 0.7, 3.4);
  box(0.28, .55, 0.95, M.paint(0x4a3a2c, .85), 4.5, 0.7, 3.4);
  col(3.3, 3.4, 1.2);
  // TV on a crate
  box(1.3, .5, .4, M.paint(0x3a322c, .6), 3.3, 0.7, 2.35);
  const tv = tvCanvas();
  const screen = add(new THREE.PlaneGeometry(1.05, 0.66), new THREE.MeshBasicMaterial({ map: tv.tex }), 3.3, 1.35, 2.16);
  box(1.15, 0.75, 0.12, M.paint(0x222018, .5), 3.3, 1.35, 2.2);
  col(3.3, 2.35, .6);
  const tvSpot = { x: X0 + 3.3, z: Z0 + 2.9, r: 1.9, act: 'tv' };

  // ---- north: console, periscope, red lever, radio, posters ----
  box(4.6, 1.05, 0.7, M.paint(0x3a403c, .5), -1.2, 0.55, 4.7);
  // blinking lights
  const blinks = [];
  for (let i = 0; i < 8; i++) {
    const m = cyl(.05, .05, .04, M.emissive(i % 3 === 0 ? 0x33ff66 : (i % 3 === 1 ? 0xffd21a : 0xff5a3a), 1.6), -2.8 + i * 0.42, 1.14, 4.45, 8);
    blinks.push(m);
  }
  // screens
  for (const sx of [-2.2, -0.4]) {
    box(0.7, 0.45, 0.04, M.emissive(0x3a6a4a, 0.8), sx, 1.55, 4.38);
  }
  col(-1.2, 4.7, 1.3);
  // periscope
  cyl(.09, .09, 2.2, M.metal(0x6a6e68, .35), -4.4, 1.2, 4.5, 10);
  cyl(.16, .12, .3, M.metal(0x6a6e68, .35), -4.4, 2.4, 4.5, 10);
  box(0.5, .16, .16, M.metal(0x4a4e48, .35), -4.15, 2.45, 4.5);
  col(-4.4, 4.5, .45);
  // big red lever
  box(0.28, 0.5, 0.28, M.paint(0x3a3a38, .5), 1.6, 1.3, 4.55);
  const lever = cyl(.05, .05, 0.7, M.paint(0xd8392c, .4), 1.6, 1.7, 4.35, 8);
  lever.rotation.x = 0.5;
  const knob = cyl(.1, .1, .12, M.paint(0xff3322, .35), 1.6, 2.0, 4.2, 10);
  col(1.6, 4.5, .4);
  // radio
  box(0.7, 0.4, 0.35, M.paint(0x5a4030, .6), 2.5, 1.3, 4.55);
  cyl(.12, .12, .02, M.paint(0x222, .4), 2.7, 1.42, 4.38, 16);
  col(2.5, 4.55, .35);

  // posters / kid drawings
  const art = [['sun', -2.6, 1.9, -D / 2 + 0.16], ['dog', 2.8, 1.9, -D / 2 + 0.16], ['star', -W / 2 + 0.16, 1.85, 2.2], ['hi', W / 2 - 0.16, 1.85, 0.4]];
  art.forEach(([k, x, y, z], i) => {
    const ry = (k === 'star') ? Math.PI / 2 : (k === 'hi' ? -Math.PI / 2 : 0);
    const m = add(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ map: drawing(k) }), x, y, z, 0, ry, 0, false);
  });

  // ---- golden GP-5 pedestal ----
  const ped = cyl(.45, .55, .5, M.concrete(0x9a968c), -2.4, 0.25, -3.6, 14);
  const gold = makePickup('gp5');
  gold.traverse(o => { if (o.isMesh && o.material && o.material.color) { const n = o.material.clone(); if (n.color) n.color.set(0xf2c318); if (n.metalness != null) { n.metalness = .7; n.roughness = .3; } o.material = n; } });
  gold.position.set(-2.4, 0.7, -3.6); gold.scale.setScalar(1.7); group.add(gold);
  const prizeGlow = glowSprite('#ffd21a', 2.2, .7); prizeGlow.position.set(-2.4, 1.15, -3.6); group.add(prizeGlow);
  const prizeBeam = add(new THREE.CylinderGeometry(.1, .28, 8, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), -2.4, 4.2, -3.6, 0, 0, 0, false);
  col(-2.4, -3.6, .5);
  const prizeSpot = { x: X0 - 2.4, z: Z0 - 3.6, r: 1.4, act: 'prize' };

  return {
    group, colliders, lights: lights.map(l => ({ ...l, x: X0 + l.x, z: Z0 + l.z })),
    entry, blinks, tv, gold, prizeGlow, prizeBeam, lever, knob,
    spots: [sleepSpot, eatSpot, tableSpot, tvSpot, pjSpot, prizeSpot],
  };
}

const FOOD = [
  { id: 'soup', icon: 'soup', col: '#ff8a5c', line: 'bunker_yum_soup' },
  { id: 'sandwich', icon: 'sandwich', col: '#e8c35a', line: 'bunker_yum_sandwich' },
  { id: 'apple', icon: 'apple', col: '#d8392c', line: 'bunker_yum_apple' },
  { id: 'cookies', icon: 'cookie', col: '#c9a06a', line: 'bunker_yum_cookies' },
];

export const BunkerHome = {
  built: false, inside: false, t: 0, tvOn: false, sleeping: false, eating: false,
  build(ctx) {
    if (this.built) return this; this.built = true; this.ctx = ctx;
    this.room = buildBunkerRoom(ctx);
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffe2b0, 0, 12, 1.3); l.userData.keep = true; ctx.scene.add(l); return l; });
    // activity HUD
    const bar = this.bar = document.createElement('div'); bar.id = 'bunkacts';
    bar.innerHTML = `
      <button data-act="sleep" aria-label="Sleep"><img alt=""></button>
      <button data-act="eat" aria-label="Eat"><img alt=""></button>
      <button data-act="tv" aria-label="Hazmat TV"><img alt=""></button>
      <button data-act="pj" aria-label="Pajamas"><img alt=""></button>`;
    document.body.appendChild(bar);
    const icons = { sleep: 'moon', eat: 'soup', tv: 'radio', pj: 'hanger' };
    bar.querySelectorAll('button').forEach(b => {
      const act = b.dataset.act; b.querySelector('img').src = iconURL(icons[act], { bg: '#f4ecd4', ring: '#161616', size: 128, col: '#161616' });
      bindPress(b, () => this.doAct(act));
    });
    const eatov = this.eatov = document.createElement('div'); eatov.id = 'bunkereat'; eatov.innerHTML = `<div class="be-panel"><p>What would you like to eat?</p><div class="be-grid"></div><button class="be-x" aria-label="Close"></button></div>`;
    document.body.appendChild(eatov);
    const grid = eatov.querySelector('.be-grid');
    for (const f of FOOD) {
      const b = document.createElement('button'); b.dataset.id = f.id; b.style.setProperty('--c', f.col);
      b.innerHTML = `<img src="${iconURL(f.icon, { bg: f.col, ring: '#161616', size: 160 })}" alt="">`;
      bindPress(b, () => this.eat(f)); grid.appendChild(b);
    }
    bindPress(eatov.querySelector('.be-x'), () => { eatov.classList.remove('on'); });
    eatov.querySelector('.be-x').innerHTML = `<img src="${iconURL('close', { col: '#fff', size: 96 })}" alt="">`;
    return this;
  },
  goIn(fromTest) {
    const ctx = this.ctx; if (this.inside || ctx.realm !== 'world') return;
    ctx.ui.fade(true); ctx.Sfx.creak();
    const go = () => {
      ctx.setOutdoors(false); ctx.realm = 'bunker'; ctx.realmOwner = this; this.inside = true;
      const it = this.room; it.group.visible = true; ctx.world.colliders.push(...it.colliders);
      this.saveCam = { dist: ctx.controls.dist, pitch: ctx.controls.tPitch }; ctx.controls.dist = 3.2; ctx.controls.tPitch = .28;
      ctx.scene.background = new THREE.Color(0x2a2016); ctx.scene.fog.color.set(0x3a2e22); ctx.scene.fog.density = .018;
      it.lights.forEach((l, i) => { const L = this.lights[i]; if (!L) return; L.position.set(l.x, l.y, l.z); L.color.set(l.color); L.intensity = 6.5; });
      ctx.place(it.entry.x, it.entry.z, it.entry.heading);
      if (ctx.Sfx.bunkerRadio) ctx.Sfx.bunkerRadio(true);
      if (!ctx.save.bunkerSaid) { ctx.save.bunkerSaid = true; ctx.Narrator.play('bunker_inside', { prio: 6 }); }
      this.bar.classList.add('on');
      ctx.ui.setExit(() => this.exit());
      setTimeout(() => ctx.ui.fade(false), 140);
    };
    fromTest ? go() : setTimeout(go, 380);
  },
  leaveRealm(instant) {
    const ctx = this.ctx; if (!this.inside) return;
    if (ctx.hero.suit === 'P') ctx.wearLastSuit('bunker_pj_back');
    this.room.group.visible = false;
    const set = new Set(this.room.colliders); ctx.world.colliders = ctx.world.colliders.filter(x => !set.has(x));
    this.lights.forEach(l => l.intensity = 0);
    if (this.saveCam) { ctx.controls.dist = this.saveCam.dist; ctx.controls.tPitch = this.saveCam.pitch; }
    ctx.setOutdoors(true); ctx.realm = 'world'; ctx.realmOwner = null; this.inside = false;
    this.tvOn = false; this.bar.classList.remove('on'); this.eatov.classList.remove('on');
    if (ctx.Sfx.bunkerRadio) ctx.Sfx.bunkerRadio(false);
    ctx.ui.setExit(null);
    if (!instant) {
      const b = ctx.GAMES.find(g => g.id === 'bunker');
      const x = b.doorWorld ? b.doorWorld.x : b.pos.x, z = b.doorWorld ? b.doorWorld.z + 1.6 : b.pos.z + 1.6;
      ctx.place(x, z, 0);
    }
  },
  exit() { const ctx = this.ctx; ctx.ui.fade(true); ctx.Sfx.creak(); setTimeout(() => { this.leaveRealm(false); setTimeout(() => ctx.ui.fade(false), 120); }, 380); },
  near(act) {
    const p = this.ctx.hero.pos;
    return this.room.spots.some(s => s.act === act && Math.hypot(p.x - s.x, p.z - s.z) < s.r);
  },
  doAct(act) {
    if (!this.inside || this.sleeping) return;
    if (act === 'eat' && this.eating) return;
    if (act === 'sleep') return this.sleep();
    if (act === 'eat') return this.openEat();
    if (act === 'tv') return this.toggleTv();
    if (act === 'pj') return this.pajamas();
  },
  sleep() {
    const ctx = this.ctx; if (this.sleeping) return;
    this.sleeping = true; ctx.ui.fade(true); ctx.Narrator.play('bunker_sleep', { prio: 6 });
    if (ctx.Sfx.snore) ctx.Sfx.snore(); if (ctx.Sfx.lullaby) ctx.Sfx.lullaby();
    setTimeout(() => {
      if (ctx.daynight && ctx.daynight.set) ctx.daynight.set(0);
      ctx.Narrator.play('bunker_morning', { prio: 7 });
      setTimeout(() => { ctx.ui.fade(false); this.sleeping = false; }, 600);
    }, 2200);
  },
  openEat() {
    const ctx = this.ctx; ctx.Narrator.play('bunker_eat', { prio: 5 }); this.eatov.classList.add('on');
  },
  eat(food) {
    const ctx = this.ctx; if (this.eating) return;
    this.eating = true; this.eatov.classList.remove('on');
    ctx.Narrator.play(food.line, { prio: 6 });
    if (food.id === 'soup' && ctx.Sfx.slurp) ctx.Sfx.slurp(); else if (ctx.Sfx.crunch) ctx.Sfx.crunch();
    ctx.points.add('bunker_eat_' + food.id, 3, null, { icon: food.icon, color: food.col });
    ctx.ui.flash(food.icon, food.col);
    setTimeout(() => { this.eating = false; }, 1600);
  },
  toggleTv() {
    this.tvOn = !this.tvOn;
    this.ctx.Narrator.play(this.tvOn ? 'bunker_tv' : 'bunker_tv_off', { prio: 5 });
    if (this.ctx.Sfx.bunkerRadio) this.ctx.Sfx.bunkerRadio(this.tvOn ? true : true); // radio keeps humming either way
  },
  pajamas() {
    const ctx = this.ctx;
    if (ctx.hero.suit === 'P') ctx.wearLastSuit('bunker_pj_back');
    else ctx.wearSuit('P', false);
  },
  tryPrize() {
    const ctx = this.ctx; if (ctx.save.bunkerPrize) return;
    if (!this.near('prize')) return;
    ctx.save.bunkerPrize = true; ctx.save.write();
    this.room.gold.visible = false; this.room.prizeGlow.visible = false; this.room.prizeBeam.visible = false;
    ctx.points.add('bunker_prize', 20, 'bunker_prize', { icon: 'gp5', color: '#f2c318' });
    ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write();
    ctx.Sfx.win(); ctx.ui.celebrate();
  },
  update(dt, ctx) {
    if (!this.inside) return;
    this.t += dt;
    // blink console
    this.room.blinks.forEach((m, i) => { if (m.material) m.material.emissiveIntensity = (Math.sin(this.t * (4 + i * .4) + i) > 0 ? 2.2 : .15); });
    this.room.lever.rotation.x = 0.4 + Math.sin(this.t * .7) * 0.08;
    if (this.tvOn) this.room.tv.paint(this.t); else { const c = this.room.tv.c; c.fillStyle = '#15120e'; c.fillRect(0, 0, 320, 200); this.room.tv.tex.needsUpdate = true; }
    if (this.room.gold.visible) { this.room.gold.rotation.y += dt * .6; this.room.prizeGlow.material.opacity = .45 + .3 * Math.sin(this.t * 3); }
    this.tryPrize();
    // highlight nearby activity buttons
    this.bar.querySelectorAll('button').forEach(b => b.classList.toggle('near', this.near(b.dataset.act)));
    // soft lamp pulse
    this.lights.forEach((L, i) => { if (L.intensity) L.intensity = 6.2 + Math.sin(this.t * 1.5 + i) * 0.5; });
  },
};
export default BunkerHome;
