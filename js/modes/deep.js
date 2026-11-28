// THE DARK GRASS — a very, very long path at the far edge of the wasteland (trailhead arch with lanterns).
// Walk under the arch and the path goes on and on into tall dark grass; it gets darker and stranger (kid-safe:
// lanterns, fireflies, glowing mushrooms, soft owl hoots) and there are treasures far in. It is streamed in chunks
// in its own place far away (x ~ -6000) so the phone only ever draws ~200 m of it. Home button or walk back to leave.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { M } from '../materials.js';
import { TRAIL, depthAt, heightAt, world } from '../world.js';
import { makePickup, glowSprite, TREASURES, RESPAWN, freshPickupId } from '../pickups.js';
import { iconURL } from '../icons.js';
import { pictoSign } from '../build.js';

const $ = s => document.querySelector(s);
const DX = -6000, CH = 60;
export const pathX = s => DX + 7 * Math.sin(s / 41) + 3 * Math.sin(s / 17 + 1);
const SPOTS = [120, 280, 480, 720, 1000, 1350, 1800, 2400];
const treasureAt = i => i < SPOTS.length ? { s: SPOTS[i], ...TREASURES[i] } : { s: 2400 + (i - SPOTS.length + 1) * 700, ...TREASURES[5], pts: 100 };
const TALKS = [[200, 'deep_d1'], [500, 'deep_d2'], [900, 'deep_d3'], [1500, 'deep_d4']];
const U = (() => { const l = Math.hypot(TRAIL.x, TRAIL.z); return { x: TRAIL.x / l, z: TRAIL.z / l }; })();

const deep = {
  id: 'deep', on: false, chunks: new Map(), treas: new Map(), took: Object.create(null), t: 0, talked: new Set(), armed: true, maxS: 0,
  build(ctx) {
    this.ctx = ctx; const { scene } = ctx;
    // trailhead arch: two dark posts, a crossbeam, two warm lanterns, a moon sign
    const ry = Math.atan2(U.x, U.z), g = new THREE.Group(); g.position.set(TRAIL.x, heightAt(TRAIL.x, TRAIL.z), TRAIL.z); g.rotation.y = ry; scene.add(g);
    const wood = M.paint(0x3b2a1c, .9);
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 3.2, 8), wood); p.position.set(sx * 1.6, 1.6, 0); p.castShadow = true; g.add(p); world.addCircle(TRAIL.x + Math.cos(ry) * sx * 1.6, TRAIL.z - Math.sin(ry) * sx * 1.6, .2);
      const lan = new THREE.Mesh(new THREE.BoxGeometry(.18, .26, .18), M.emissive(0xffb04a, 2.2)); lan.position.set(sx * 1.25, 2.55, 0); g.add(lan); const gl = glowSprite('#ffb04a', 1.6, .6); gl.position.copy(lan.position); g.add(gl); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.7, .2, .2), wood); beam.position.y = 3.05; beam.rotation.z = .04; beam.castShadow = true; g.add(beam);
    pictoSign(scene, TRAIL.x - U.x * 2 + U.z * 2.6, TRAIL.z - U.z * 2 - U.x * 2.6, 'moon', { bg: '#2c3a5a', ring: '#161616', h: 2.2, size: .95 });
    // the deep place: a ground sheet that follows you, mist, fireflies
    this.root = new THREE.Group(); this.root.userData.keep = true; this.root.visible = false; scene.add(this.root);
    const gm = M.ground().clone(); gm.vertexColors = false; gm.color = new THREE.Color(0x585a4c);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), gm); this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.root.add(this.ground);
    this.pathMat = M.mud().clone(); this.pathMat.color = new THREE.Color(0x6b5a44); this.pathMat.side = THREE.DoubleSide;
    this.postGeo = new THREE.CylinderGeometry(.05, .06, 1.5, 6); this.lanGeo = new THREE.BoxGeometry(.16, .22, .16); this.lanMat = M.emissive(0xffc266, 2.4);
    this.capGeo = new THREE.SphereGeometry(.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); this.stemGeo = new THREE.CylinderGeometry(.025, .035, .18, 6); this.capMat = M.emissive(0x52e0ff, 1.3); this.stemMat = M.paint(0xd8d8c8, .8);
    const N = 70, pos = new Float32Array(N * 3); this.ffSeed = Array.from({ length: N }, () => [Math.random() * 30 - 15, .3 + Math.random() * 2.2, Math.random() * 30 - 15, Math.random() * 6]);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'), gr = c.createRadialGradient(16, 16, 1, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(.3, 'rgba(220,255,120,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
    this.ff = new THREE.Points(pg, new THREE.PointsMaterial({ size: .35, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.ff.frustumCulled = false; this.root.add(this.ff);
    this.fogCol = new THREE.Color(); this.c0 = new THREE.Color(0x5d6656); this.c1 = new THREE.Color(0x05070b);
    // grass out there: full, tall and dark; the path itself is clear
    ctx.deepMask = (x, z) => Math.abs(x - pathX(-z)) < 1.6 || z > 4 ? 0 : 1;
    ctx.grass.tint = (x, z, cv, col, sc) => {
      if (x < -1000) { const k = 1 - Math.exp(Math.min(0, z) / 420); col.setHSL(.24 + cv * .05, .28 - k * .12, .2 + cv * .07 - k * .1); sc.y *= 1.6 + k * .9; sc.x *= 1.1; return; }
      const dp = depthAt(x, z), a = (x - TRAIL.x) * U.x + (z - TRAIL.z) * U.z, b = Math.abs((x - TRAIL.x) * U.z - (z - TRAIL.z) * U.x);
      if (a > -6 && b < 14) { col.setHSL(.24 + cv * .04, .22, .26 + cv * .06); sc.y *= 1.5; return; } // dark grass begins at the arch
      col.setHSL(.11 + cv * .02, .32 - dp * .2, .62 + cv * .14 - dp * .12);
    };
    // HUD: home button + how-deep meter
    const home = document.createElement('button'); home.id = 'deephome'; home.setAttribute('aria-label', 'Go back'); home.innerHTML = `<img src="${iconURL('house', { bg: '#f4d21b', size: 128 })}" alt="">`; document.body.appendChild(home);
    home.onclick = () => { ctx.Sfx.click(); this.leave(); };
    const meter = document.createElement('div'); meter.id = 'deepmeter'; meter.innerHTML = `<img src="${iconURL('feet', { bg: '#2c3a5a', col: '#e8eef8', size: 96 })}" alt=""><div class="bar"><i></i></div><b>0</b>`; document.body.appendChild(meter);
    this.home = home; this.meter = meter;
  },
  get sNow() { return -this.ctx.hero.pos.z; },
  dive(fromTest) {
    const ctx = this.ctx; if (this.on || ctx.realm !== 'world') return;
    ctx.ui.fade(true); ctx.Sfx.whir();
    const go = () => {
      ctx.setOutdoors(false); ctx.realm = 'deep'; ctx.realmOwner = this; this.on = true; this.root.visible = true; document.body.classList.add('deep');
      this.saveFar = ctx.camera.far; ctx.camera.far = 140; ctx.camera.updateProjectionMatrix();
      ctx.scene.background = this.fogCol; ctx.place(pathX(3), -3, Math.PI); this.stream(); this.armed = false; this.maxS = 0;
      ctx.Narrator.play('deep_start', { prio: 6 });
      setTimeout(() => ctx.ui.fade(false), 150);
    };
    fromTest ? go() : setTimeout(go, 420);
  },
  leave() { const ctx = this.ctx; if (!this.on) return; ctx.ui.fade(true); ctx.Sfx.whir(); setTimeout(() => { this.leaveRealm(false); ctx.Narrator.play('deep_home', { prio: 5 }); setTimeout(() => ctx.ui.fade(false), 150); }, 420); },
  leaveRealm(instant) {
    const ctx = this.ctx; if (!this.on) return; this.on = false; this.root.visible = false; document.body.classList.remove('deep');
    ctx.camera.far = this.saveFar || 450; ctx.camera.updateProjectionMatrix(); const L = ctx.pointLights && ctx.pointLights[0]; if (L) L.intensity = 0;
    ctx.setOutdoors(true); ctx.realm = 'world'; ctx.realmOwner = null;
    if (!instant) ctx.place(TRAIL.x - U.x * 3, TRAIL.z - U.z * 3, Math.atan2(-U.x, -U.z));
    this.armed = false;
  },
  // build/drop path chunks + treasures around where you are
  stream() {
    const s = Math.max(0, this.sNow), ci = Math.floor(s / CH), want = new Set([ci - 1, ci, ci + 1, ci + 2].filter(i => i >= 0));
    for (const [i, g] of this.chunks) if (!want.has(i)) { this.root.remove(g); g.traverse(o => { if (o.geometry && o.userData.own) o.geometry.dispose(); }); this.chunks.delete(i); }
    for (const i of want) if (!this.chunks.has(i)) this.chunks.set(i, this.chunk(i));
    for (let k = 0; k < 40; k++) {
      const tr = treasureAt(k); if (tr.s > s + 220) break;
      const base = 'deep_' + k; if (Math.abs(tr.s - s) >= 220 || this.treas.has(base)) continue;
      const item = { id: base, baseId: base, gen: 1 };
      if (this.ctx.points.has(item.id) && this.took[base] && this.t - this.took[base] < RESPAWN) continue;
      if (this.ctx.points.has(item.id)) freshPickupId(item, this.ctx.points);
      this.treas.set(base, this.treasure(item, tr));
    }
    for (const [base, o] of this.treas) if (Math.abs(o.s - s) > 260 && !o.popping) { this.root.remove(o.g); this.treas.delete(base); }
  },
  chunk(i) {
    const g = new THREE.Group(), s0 = i * CH, R = (() => { let v = i * 9301 + 49297; return () => (v = (v * 233280 + 1) % 2147483647) / 2147483647; })();
    const pos = [], idx = []; for (let k = 0; k <= 30; k++) { const s = s0 + k * 2, x = pathX(s); const w = 1.15 + .25 * Math.sin(s * .3); pos.push(x - w, .03, -s, x + w, .03, -s); if (k) { const b = (k - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const uv = []; for (let k = 0; k <= 30; k++) uv.push(0, k * .5, 1, k * .5); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.setIndex(idx); pg.computeVertexNormals();
    const pm = new THREE.Mesh(pg, this.pathMat); pm.receiveShadow = true; pm.userData.own = true; g.add(pm);
    const k = 1 - Math.exp(-s0 / 420), posts = [], lans = [], stems = [], caps = [];
    const put = (list, geo, x, y, z, sc = 1) => { const q = geo.clone(); q.scale(sc, sc, sc); q.translate(x, y, z); list.push(q); };
    for (let s = s0 + 7; s < s0 + CH; s += 15) { const side = Math.round(s / 15) % 2 ? 1 : -1, x = pathX(s) + side * 1.9;
      put(posts, this.postGeo, x, .75, -s); put(lans, this.lanGeo, x, 1.55, -s); const gl = glowSprite('#ffb85a', 2.2, .55); gl.position.set(x, 1.55, -s); g.add(gl); }
    const nm = 3 + Math.floor(k * 10);
    for (let m = 0; m < nm; m++) { const s = s0 + R() * CH, side = R() < .5 ? -1 : 1, x = pathX(s) + side * (1.8 + R() * 4);
      for (let q = 0; q < 3; q++) { const ox = x + (R() - .5) * .6, oz = -s + (R() - .5) * .6, sc = .6 + R() * .9; put(stems, this.stemGeo, ox, .09 * sc, oz, sc); put(caps, this.capGeo, ox, .18 * sc, oz, sc); }
      if (R() < .5) { const gl = glowSprite('#52e0ff', 1.4, .35); gl.position.set(x, .3, -s); g.add(gl); } }
    // one mesh per material per chunk keeps draw calls low on phones
    for (const [list, mat] of [[posts, M.paint(0x2e2318, .9)], [lans, this.lanMat], [stems, this.stemMat], [caps, this.capMat]]) if (list.length) { const mm = new THREE.Mesh(mergeGeometries(list), mat); mm.userData.own = true; g.add(mm); list.forEach(q => q.dispose()); }
    this.root.add(g); return g;
  },
  treasure(item, tr) {
    const g = new THREE.Group(), x = pathX(tr.s) + 1.1; g.position.set(x, 0, -tr.s); const id = item.id;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(.45, .55, .25, 14), M.concrete(0x8a8a86)); ped.position.y = .12; ped.castShadow = true; g.add(ped);
    const m = makePickup(tr.id); m.scale.setScalar(1.6); m.position.y = .25; g.add(m);
    const gl = glowSprite(tr.color, 2.6, .8); gl.position.y = .8; g.add(gl);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.08, .3, 14, 10, 1, true), new THREE.MeshBasicMaterial({ color: tr.color, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.position.y = 7; g.add(beam);
    this.root.add(g); return { g, m, gl, s: tr.s, x, z: -tr.s, tr, popping: 0, id, baseId: item.baseId || id, gen: item.gen || 1 };
  },
  update(dt, ctx) {
    this.t += dt; const p = ctx.hero.pos;
    if (!this.on) {
      if (!ctx.started || ctx.realm !== 'world' || ctx.activeGame || ctx.overlay) return;
      const d = Math.hypot(p.x - TRAIL.x, p.z - TRAIL.z);
      if (!this.armed) { if (d > 3) this.armed = true; return; }
      if (d < 1.2) this.dive();
      return;
    }
    // keep to the grass corridor; walking back past the start takes you home
    const s = -p.z, cx = pathX(s);
    if (p.x < cx - 9) p.x = cx - 9; if (p.x > cx + 9) p.x = cx + 9;
    if (s < -5 && !this.leaving) { this.leaving = true; this.leave(); setTimeout(() => this.leaving = false, 800); return; }
    this.maxS = Math.max(this.maxS, s);
    if (Math.floor(s / 10) !== this.lastS) { this.lastS = Math.floor(s / 10); this.stream(); }
    const k = 1 - Math.exp(-Math.max(0, s) / 420);
    this.fogCol.copy(this.c0).lerp(this.c1, k); ctx.scene.fog.color.copy(this.fogCol); ctx.scene.fog.density = .028 + .055 * k;
    ctx.light.hemi.intensity = .34 - .26 * k; ctx.light.sun.intensity = .25 * (1 - k); ctx.scene.environmentIntensity = .3 - .24 * k;
    ctx.Sfx.setAmbience(.2 + .05 * k, .15 + .45 * k);
    if (Math.random() < dt * (.03 + .05 * k)) { const f = 300 + Math.random() * 60; ctx.Sfx.tone(f, .35, { g: .05 }); ctx.Sfx.tone(f * .82, .5, { g: .05, at: .45 }); } // soft owl
    if (Math.random() < dt * .05) [1568, 1976, 2349].forEach((f, i) => ctx.Sfx.tone(f, .3, { g: .015, at: i * .12 })); // twinkle
    const L = ctx.pointLights[0]; L.color.set(0xffd9a0); L.position.set(p.x, 2.3, p.z + .6); L.intensity = 2.5 + 3 * k; L.distance = 11; L.userData.flick = false;
    this.ground.position.set(Math.round(p.x / 6.5) * 6.5, 0, Math.round(p.z / 6.5) * 6.5);
    const fp = this.ff.geometry.attributes.position; this.ffSeed.forEach(([x, y, z, ph], i) => { const wx = ((x + Math.sin(this.t * .3 + ph) * 2 - p.x % 30 + 45) % 30) - 15, wz = ((z + Math.cos(this.t * .25 + ph) * 2 - p.z % 30 + 45) % 30) - 15; fp.setXYZ(i, p.x + wx, y + Math.sin(this.t + ph) * .3, p.z + wz); }); fp.needsUpdate = true;
    this.ff.material.opacity = .4 + .6 * k;
    for (const [n, d] of TALKS) if (s > n && !this.talked.has(n)) { this.talked.add(n); ctx.Narrator.play(d, { prio: 4, queue: true }); }
    // treasures
    for (const [id, o] of this.treas) {
      if (o.popping) { o.popping += dt / .8; o.m.position.y = .25 + o.popping * 1.5; o.m.scale.setScalar(1.6 + o.popping); if (o.popping >= 1) { this.root.remove(o.g); this.treas.delete(id); } continue; }
      o.m.rotation.y += dt * .8; o.gl.material.opacity = .6 + .3 * Math.sin(this.t * 2.5);
      if (Math.hypot(p.x - o.x, p.z - o.z) < 1.7) { freshPickupId(o, ctx.points); const k2 = +(o.baseId || o.id).split('_')[1]; if (ctx.points.add(o.id, o.tr.pts, k2 < 8 ? 'deep_r' + k2 : 'deep_rmore', { icon: 'star', color: o.tr.color })) { o.popping = .001; this.took[o.baseId || o.id] = this.t; } }
    }
    // meter
    this.meter.querySelector('b').textContent = Math.max(0, Math.round(s)) + ' m'; this.meter.querySelector('i').style.width = (k * 100).toFixed(0) + '%';
  },
};
export default deep;
