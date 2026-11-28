// World builders: tilted broken concrete ruins, rusty radiation signs, zone fences + gates, camp, road, props.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { M } from './materials.js';
import { model } from './assets.js';
import { heightAt, world, RINGS, GATE_HALF, depthAt, ROADS } from './world.js';
import { picto } from './icons.js';

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const NI = g => (g.index ? g.toNonIndexed() : g);
function clean(g) { // keep only position/normal/uv so geometries can be merged
  g = NI(g); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}
function place(g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3().setScalar(1).multiplyScalar(s)); g.applyMatrix4(m); return g; }

// ---------- ruined building ----------
// x,z centre, w (along x) d (along z), floors, ry rotation, tilt (rad), dmg 0..1
export function ruin(scene, { x, z, w, d, floors, ry = 0, tilt = .06, dmg = .5, seed = 1 }) {
  const R = rng(seed), H = floors * 3.1, T = .28, conc = [], bars = [], slabs = []; let doorLocal = 0;
  const wall = (len, hgt, off, rotY, side) => {
    const s = new THREE.Shape(); const pts = [[-len / 2, 0], [len / 2, 0]];
    // broken top edge: one end collapses more
    const collapse = R() < dmg ? (R() < .5 ? 1 : -1) : 0, steps = Math.max(4, Math.round(len / 1.2));
    const nW0 = Math.max(1, Math.floor((len - 1.2) / 2.6)), doorX = -len / 2 + (Math.floor(nW0 / 2) + .5) * len / nW0;
    for (let i = steps; i >= 0; i--) {
      const u = i / steps, xx = -len / 2 + u * len; let y = hgt - R() * 1.1 * dmg - (R() < .25 * dmg ? R() * 2.5 : 0);
      if (collapse) { const k = collapse > 0 ? u : 1 - u; y -= Math.pow(k, 2) * hgt * (.35 + .4 * dmg); }
      pts.push([xx, Math.max(side === 0 && Math.abs(xx - doorX) < 1.6 ? 3.0 : .6, y)]);
    }
    if (side === 0) doorLocal = doorX;
    s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
    // windows per floor, skipping ones above the broken edge
    const nWin = Math.max(1, Math.floor((len - 1.2) / 2.6));
    for (let f = 0; f < floors; f++) for (let i = 0; i < nWin; i++) {
      const cx = -len / 2 + (i + .5) * len / nWin, y0 = f * 3.1 + .95, wW = 1.15, wH = 1.45;
      const edge = pts.slice(2).reduce((m, p) => Math.abs(p[0] - cx) < 1.3 ? Math.min(m, p[1]) : m, 1e9);
      const isDoor = f === 0 && side === 0 && i === Math.floor(nWin / 2);
      if (!isDoor && y0 + wH > edge - .35) continue;
      if (isDoor) { const h = new THREE.Path(); h.moveTo(cx - .7, .05); h.lineTo(cx + .7, .05); h.lineTo(cx + .7, 2.3); h.lineTo(cx - .7, 2.3); s.holes.push(h); continue; }
      const h = new THREE.Path(); const j = () => (R() - .5) * .12 * dmg;
      h.moveTo(cx - wW / 2 + j(), y0 + j()); h.lineTo(cx + wW / 2 + j(), y0 + j()); h.lineTo(cx + wW / 2 + j(), y0 + wH + j()); h.lineTo(cx - wW / 2 + j(), y0 + wH + j()); s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -T / 2); g.rotateY(rotY); g.translate(off[0], 0, off[1]); conc.push(clean(g));
    return pts;
  };
  wall(w, H, [0, d / 2], 0, 0); wall(w, H, [0, -d / 2], Math.PI, 1); wall(d - T, H, [w / 2, 0], Math.PI / 2, 2); wall(d - T, H, [-w / 2, 0], -Math.PI / 2, 3);
  // floor slabs with broken corners and rebar sticking out
  for (let f = 1; f < floors; f++) {
    if (R() < dmg * .45) continue;
    const s = new THREE.Shape(), cut = R() * .5 * dmg + .1;
    s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2 - d * cut); s.lineTo(w / 2 - w * cut * 1.2, d / 2 - d * cut * .3); s.lineTo(w / 2 - w * cut * 1.6, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, f * 3.1, 0); slabs.push(clean(g));
    for (let k = 0; k < 7; k++) { const bx = w / 2 - w * cut * (1 + R() * .6), bz = d / 2 - d * cut * R(); const c = new THREE.CylinderGeometry(.014, .014, .4 + R() * .7, 5); place(c, bx, f * 3.1 - .1, bz, (R() - .5) * 1.5, 0, (R() - .5) * 1.5); bars.push(clean(c)); }
  }
  // rubble heaps around the base
  const rub = Math.round(10 + dmg * 22);
  for (let i = 0; i < rub; i++) {
    const a = R() * 6.28, rr = (R() < .5 ? R() * .45 : .5 + R() * .4), px = Math.cos(a) * (w / 2 + 1.2) * rr * 1.4, pz = Math.sin(a) * (d / 2 + 1.2) * rr * 1.4;
    if (Math.abs(px - doorLocal) < 1.6 && pz > d / 2 - 1) continue;
    const g = new THREE.DodecahedronGeometry(.25 + R() * .7 * (.5 + dmg), 0); g.scale(1, .45 + R() * .35, 1 + R() * .5);
    place(g, px, .05, pz, R(), R() * 6, R()); conc.push(clean(g));
  }
  const gC = mergeGeometries([...conc, ...slabs]), grp = new THREE.Group();
  const dark = depthAt(x, z), mc = M.concrete(new THREE.Color(0xc3bdb1).lerp(new THREE.Color(0x8e8a83), dark).getHex());
  const m = new THREE.Mesh(gC, mc); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  if (bars.length) { const b = new THREE.Mesh(mergeGeometries(bars), M.rust(0x8a6a50)); grp.add(b); }
  // a few interior/outside props
  grp.rotation.set(tilt * (R() < .5 ? 1 : -1), ry, tilt * .6 * (R() - .5) * 2, 'YXZ');
  grp.position.set(x, heightAt(x, z) - .35 - Math.abs(tilt) * Math.max(w, d) * .25, z);
  scene.add(grp);
  world.colliders.push({ type: 'b', x, z, hw: w / 2 + .15, hd: d / 2 + .15, c: Math.cos(ry), s: Math.sin(ry), tall: true });
  // dark doorway: every building can be entered (see modes/indoors.js)
  const dk = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.25), new THREE.MeshBasicMaterial({ color: 0x0e0d0b })); dk.position.set(doorLocal, 1.15, d / 2 - .25); grp.add(dk);
  grp.userData.doorX = doorLocal;
  return grp;
}

// ---------- radiation warning signs (merged into two meshes) ----------
export function signTexture(kind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = '#5d5a52'; x.fillRect(0, 0, 256, 256);
  if (kind === 'tri') { x.fillStyle = '#e2b51c'; x.beginPath(); x.moveTo(128, 14); x.lineTo(246, 236); x.lineTo(10, 236); x.closePath(); x.fill(); x.lineWidth = 12; x.strokeStyle = '#111'; x.stroke(); }
  else { x.fillStyle = '#e2b51c'; x.fillRect(8, 8, 240, 240); x.lineWidth = 10; x.strokeStyle = '#111'; x.strokeRect(14, 14, 228, 228); }
  // trefoil
  const cx = 128, cy = kind === 'tri' ? 158 : 128, R1 = kind === 'tri' ? 62 : 86, r0 = R1 * .18;
  x.fillStyle = '#111'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R1, a - Math.PI / 6, a + Math.PI / 6); x.closePath(); x.fill(); }
  x.fillStyle = '#e2b51c'; x.beginPath(); x.arc(cx, cy, r0 * 1.5, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(cx, cy, r0, 0, 7); x.fill();
  // rust, grime and chipped paint
  let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const px = R() * 256, py = R() * 256, r = 1 + R() * (R() < .1 ? 14 : 4); x.fillStyle = `rgba(${90 + R() * 60},${45 + R() * 30},${20 + R() * 15},${.25 + R() * .55})`; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
  const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(60,50,35,.05)'); gr.addColorStop(1, 'rgba(60,45,25,.45)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(80,45,20,${.2 + R() * .3})`; x.lineWidth = 1 + R() * 2; const px = R() * 256; x.beginPath(); x.moveTo(px, R() * 120); x.lineTo(px + (R() - .5) * 6, 140 + R() * 116); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class Signs {
  constructor() { this.sq = []; this.tri = []; this.posts = []; this.spots = []; }
  add(x, z, { ry = 0, kind = 'sq', lean = .12, h = 1.35, s = .62, R = Math.random } = {}) {
    this.spots.push({ x, z });
    const y = heightAt(x, z), lx = (R() - .5) * lean * 2, lz = (R() - .5) * lean * 2;
    const p = new THREE.CylinderGeometry(.03, .035, h, 6); p.translate(0, h / 2, 0); place(p, x, y - .1, z, lx, ry, lz); this.posts.push(clean(p));
    const pl = new THREE.PlaneGeometry(s, s); pl.translate(0, h - s * .45, .04); const g2 = pl.clone(); g2.rotateY(Math.PI); g2.translate(0, 0, 0);
    // back face gets the plain metal corner of the texture
    const uv = g2.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .01, .01);
    const both = mergeGeometries([clean(pl), clean(g2)]); place(both, x, y - .1, z, lx, ry + (R() - .5) * .3, lz + (R() - .5) * .25);
    (kind === 'tri' ? this.tri : this.sq).push(both);
  }
  finish(scene) {
    const mk = (list, kind) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ map: signTexture(kind), roughness: .7, metalness: .25, side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true; scene.add(m); };
    mk(this.sq, 'sq'); mk(this.tri, 'tri');
    if (this.posts.length) { const m = new THREE.Mesh(mergeGeometries(this.posts), M.rust(0x9a8a7a)); m.castShadow = true; scene.add(m); }
  }
}

// ---------- zone fences with gates ----------
function chainTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.strokeStyle = 'rgba(150,150,145,1)'; x.lineWidth = 3;
  for (let i = -128; i < 256; i += 21) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); x.beginPath(); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function fences(scene, signs) {
  const R = rng(99), posts = [], panel = { pos: [], uv: [], idx: [] }, H = 2.1;
  for (const ring of RINGS) {
    const gateA = Math.atan2(ring.gate[1] - ring.cz, ring.gate[0] - ring.cx), gap = (GATE_HALF + .4) / ring.r;
    const n = Math.round(ring.r * 2 * Math.PI / 3.2);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const a = gateA + gap + (i / n) * (Math.PI * 2 - 2 * gap), x = ring.cx + Math.cos(a) * ring.r, z = ring.cz + Math.sin(a) * ring.r, y = heightAt(x, z);
      const lean = (R() - .5) * .12 * (1 + depthAt(x, z)); posts.push([x, y, z, lean, a]);
      if (prev) {
        const b = panel.pos.length / 3, u0 = prev.u, u1 = u0 + Math.hypot(x - prev.x, z - prev.z) / 1.4, sag = .08;
        panel.pos.push(prev.x, prev.y + .05, prev.z, x, y + .05, z, x + Math.sin(lean) * .1, y + H, z, prev.x, prev.y + H - sag, prev.z);
        panel.uv.push(u0, 0, u1, 0, u1, H / 1.4, u0, H / 1.4); panel.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        prev = { x, y, z, u: u1 };
      } else prev = { x, y, z, u: 0 };
      if (i % 6 === 3) signs.add(x + Math.cos(a) * .5, z + Math.sin(a) * .5, { ry: -a - Math.PI / 2 + Math.PI, kind: i % 12 === 3 ? 'tri' : 'sq', R, lean: .05, h: 1.5, s: .55 });
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(panel.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(panel.uv, 2)); g.setIndex(panel.idx); g.computeVertexNormals();
  const fm = new THREE.MeshStandardMaterial({ map: chainTexture(), alphaTest: .4, side: THREE.DoubleSide, metalness: .6, roughness: .5, color: 0xb0aca2 }); fm.alphaToCoverage = true;
  const fmesh = new THREE.Mesh(g, fm); fmesh.castShadow = true; scene.add(fmesh);
  const pg = new THREE.CylinderGeometry(.04, .045, H + .3, 6); pg.translate(0, (H + .3) / 2 - .2, 0);
  const im = new THREE.InstancedMesh(pg, M.rust(0xa09a90), posts.length), m4 = new THREE.Matrix4();
  posts.forEach(([x, y, z, lean, a], i) => { m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean * Math.cos(a), 0, lean * Math.sin(a))), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); });
  im.castShadow = true; scene.add(im);
}
function stripeTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const x = cv.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f0ea' : '#c8261e'; x.fillRect(i * 32, 0, 32, 32); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Gate: barrier arm between two concrete blocks, a booth light. Returns {arm, open(bool)}
export function gate(scene, ring) {
  const [gx, gz] = ring.gate, y = heightAt(gx, gz), g = new THREE.Group(); g.position.set(gx, y, gz); scene.add(g);
  for (const sx of [-1, 1]) {
    const b = model('concrete_road_barrier'); b.position.set(sx * (GATE_HALF + .9), 0, 0); b.rotation.y = Math.PI / 2; g.add(b);
    world.addBox(gx + sx * (GATE_HALF + .9), gz, .35, 1.1, 0);
  }
  const post = new THREE.Mesh(new THREE.BoxGeometry(.25, 1.1, .25), M.paint(0x2c2c2c, .6)); post.position.set(-GATE_HALF - .2, .55, .5); post.castShadow = true; g.add(post);
  const pivot = new THREE.Group(); pivot.position.set(-GATE_HALF - .2, 1.0, .5); g.add(pivot);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2 + .5, .1, .1), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: .5 })); arm.position.x = GATE_HALF + .25; arm.castShadow = true; pivot.add(arm);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), M.emissive(0xff3322, 2)); lamp.position.set(-GATE_HALF - .2, 1.18, .5); g.add(lamp);
  // coloured zone band on the barriers so kids learn the colours
  const band = new THREE.Mesh(new THREE.BoxGeometry(.72, .18, 2.3), M.paint(new THREE.Color(ring.color).getHex(), .5));
  for (const sx of [-1, 1]) { const b = band.clone(); b.position.set(sx * (GATE_HALF + .9), .62, 0); g.add(b); }
  let ang = 0, target = 0;
  return {
    ring, group: g, lamp,
    open(v) { target = v ? -1.35 : 0; world.gates[ring.id] = !!v; lamp.material = M.emissive(v ? 0x33ff55 : 0xff3322, 2); },
    update(dt) { ang += (target - ang) * (1 - Math.exp(-dt * 3)); pivot.rotation.z = -ang; },
  };
}

// ---------- road ----------
export function road(scene) {
  const W = 5.4;
  ROADS.forEach((L, ri) => {
    const pos = [], uv = [], idx = [];
    const pts = []; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5)); for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
    let v = 0; const base = pos.length / 3;
    pts.forEach(([x, z], i) => {
      const [px, pz] = pts[Math.max(0, i - 1)], [qx, qz] = pts[Math.min(pts.length - 1, i + 1)], tx = qx - px, tz = qz - pz, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
      if (i) v += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]) / W;
      for (const s of [-1, 1]) { const X = x + s * W / 2 * nx, Z = z + s * W / 2 * nz; pos.push(X, heightAt(X, Z) + .04, Z); uv.push(s < 0 ? 0 : 1, v); }
      if (i) { const b = base + (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // each road draws slightly above the one before (polygon offset) so the junctions don't flicker
    const mat = M.concrete2(0x77736c).clone(); mat.polygonOffset = true; mat.polygonOffsetFactor = -1 - ri * 2; mat.polygonOffsetUnits = -2 - ri * 4;
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = ri; scene.add(m);
  });
}

// ---------- camp ----------
function canvasTex(draw, w = 256, h = 256) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function tent(scene, x, z, ry, { w = 4, d = 5, h = 2.6, color = 0x5d6142, cross = false, open = true } = {}) {
  const g = new THREE.Group(), y = heightAt(x, z);
  let mat = M.canvas(color, 3);
  if (cross) { const t = canvasTex((c, W, H) => { c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, W, H); c.fillStyle = '#c9221b'; c.fillRect(W * .4, H * .2, W * .2, H * .6); c.fillRect(W * .2, H * .4, W * .6, H * .2); }); mat = new THREE.MeshStandardMaterial({ map: t, roughness: .95, side: THREE.DoubleSide }); }
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h * .55); s.lineTo(0, h); s.lineTo(w / 2, h * .55); s.lineTo(w / 2, 0);
  if (open) s.lineTo(w * .28, 0), s.lineTo(w * .28, h * .62), s.lineTo(-w * .28, h * .62), s.lineTo(-w * .28, 0);
  s.closePath();
  const front = new THREE.ShapeGeometry(s); const back = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(-w / 2, h * .55), new THREE.Vector2(0, h), new THREE.Vector2(w / 2, h * .55), new THREE.Vector2(w / 2, 0)]));
  const scaleUV = (geo) => { const u = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h); };
  scaleUV(front); scaleUV(back);
  const f = new THREE.Mesh(front, M.canvas(color, 3)); f.position.z = d / 2; g.add(f);
  const b = new THREE.Mesh(back, M.canvas(color, 3)); b.position.z = -d / 2; g.add(b);
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(d, h * .55), M.canvas(color, 3)); wall.rotation.y = Math.PI / 2; wall.position.set(sx * w / 2, h * .275, 0); g.add(wall);
    const roofW = Math.hypot(w / 2, h * .45) + .12, slope = Math.atan2(h * .45, w / 2), rg = new THREE.PlaneGeometry(roofW, d + .3);
    rg.rotateX(-Math.PI / 2); rg.rotateZ(-sx * slope); const roof = new THREE.Mesh(rg, mat);
    roof.position.set(sx * w / 4, h * .775, 0); g.add(roof);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.side = THREE.DoubleSide; } });
  g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  world.colliders.push({ type: 'b', x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), tall: false, tent: true });
  return g;
}
// picture sign on a pole (hanger, red cross, game icons) - always faces the player
export function pictoSign(scene, x, z, icon, { h = 2.6, size = 1.1, bg = '#f4d21b', ring = '#1a1a1a' } = {}) {
  const tex = canvasTex((c, W, H) => { c.fillStyle = ring; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 14, 0, 7); c.fill(); picto(c, icon, W / 2, H / 2, W * .3); });
  const y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, h, 6), M.metal(0x777777, .5)); pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: true })); disc.scale.set(size, size, 1); disc.position.y = h + size * .3; g.add(disc);
  scene.add(g); return g;
}
export function prop(scene, name, x, z, { ry = 0, s = 1, tilt = 0, collide = 0, y = 0 } = {}) {
  const m = model(name, { scale: s }); m.position.set(x, heightAt(x, z) + y, z); m.rotation.set(tilt, ry, tilt * .5); scene.add(m);
  if (collide) world.addCircle(x, z, collide); return m;
}
export function sandbags(scene, x, z, ry, n = 6) {
  const g = new THREE.CapsuleGeometry(.16, .42, 4, 8); g.rotateZ(Math.PI / 2); g.scale(1, .55, .9);
  const im = new THREE.InstancedMesh(g, M.canvas(0x9c8a63, 2), n * 2), m4 = new THREE.Matrix4(), R = rng(n * 31 + x);
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const off = (i - n / 2 + (r ? .5 : 0)) * .62; m4.compose(new THREE.Vector3(off, .1 + r * .18, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (R() - .5) * .2, 0)), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(r * n + i, m4); }
  im.position.set(x, heightAt(x, z), z); im.rotation.y = ry; im.castShadow = true; im.receiveShadow = true; scene.add(im);
  world.addBox(x, z, n * .31, .3, ry);
}

// ---------- changing closet in front of each area gate ----------
// A walk-in metal locker booth: open front, rail of hanging suits (the one this area needs in the middle, lit),
// boots on the floor, a bench, a coloured band + big letter. Walk inside and you change (see main.js closets()).
const SUIT_LOOK = {
  D: () => M.canvas(0xc5a963, 3), C: () => M.tyvek(0xf1c51c), B: () => M.coated(0xe8701e), A: () => M.coated(0xffd000, .25),
};
function coverallGeo() {
  const P = [[-.26, 0], [-.08, 0], [0, .64], [.08, 0], [.26, 0], [.24, .78], [.26, 1.02], [.3, 1.04], [.31, .7], [.42, .72], [.41, 1.22], [.3, 1.36], [.1, 1.42], [-.1, 1.42], [-.3, 1.36], [-.41, 1.22], [-.42, .72], [-.31, .7], [-.3, 1.04], [-.26, 1.02], [-.24, .78]];
  const s = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -.04);
  const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 1.5, p.getY(i) * 1.5); return g;
}
let _cov = null;
function hangingSuit(id) {
  const g = new THREE.Group(), mat = SUIT_LOOK[id]();
  _cov = _cov || coverallGeo();
  const body = new THREE.Mesh(_cov, mat); body.castShadow = true; g.add(body); body.position.y = -1.62;
  const hood = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), mat); hood.scale.set(1, 1.1, .8); hood.position.y = -.12; g.add(hood);
  if (id === 'C' || id === 'B') { const v = new THREE.Mesh(new THREE.CircleGeometry(.085, 20), M.lens()); v.position.set(0, -.12, .105); g.add(v); }
  if (id === 'A') { const v = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * .6), M.visor()); v.rotation.x = Math.PI / 2; v.position.set(0, -.12, .02); g.add(v); }
  const glove = M.rubber(id === 'D' ? 0x6b4a2e : 0x2f6b2a);
  for (const sx of [-1, 1]) { const gl = new THREE.Mesh(new THREE.BoxGeometry(.11, .14, .06), glove); gl.position.set(sx * .365, -1.62 + .64, 0); g.add(gl); }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.035, .006, 6, 12, Math.PI * 1.4), M.metal(0x999999, .4)); hook.position.y = .06; g.add(hook);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .56, 6), M.metal(0x999999, .4)); bar.rotation.z = Math.PI / 2; bar.position.y = -.17; g.add(bar);
  return g;
}
export function changingCloset(scene, ring, x, z, ry) {
  const g = new THREE.Group(), y = heightAt(x, z); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const W = 2.8, D = 1.9, H = 2.5, T = .06, shell = M.paint(0x58624f, .55, .35), inner = M.paint(0xb9b8ae, .7), trim = M.rust(0x8a8070);
  const box = (w, h, d, m, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  box(W, H, T, shell, 0, H / 2, -D / 2); box(W - .1, H - .1, .01, inner, 0, H / 2, -D / 2 + .04);
  for (const sx of [-1, 1]) { box(T, H, D, shell, sx * W / 2, H / 2, 0); box(.01, H - .1, D - .1, inner, sx * (W / 2 - .04), H / 2, 0); }
  box(W + .2, T * 1.5, D + .3, shell, 0, H + .03, .08); box(W, .05, D, M.concrete2(0x8c877f), 0, .025, 0);
  box(W + .2, .32, .08, M.paint(new THREE.Color(ring.color).getHex(), .5), 0, H - .12, D / 2 + .1);           // zone colour band
  for (const sx of [-1, 1]) box(.08, H, .08, trim, sx * W / 2, H / 2, D / 2);
  // open locker doors swung outward
  for (const sx of [-1, 1]) { const d = box(.7, H - .2, .04, shell, 0, H / 2, 0); d.position.set(sx * (W / 2 + .3), H / 2, D / 2 + .25); d.rotation.y = sx * -1.1; for (let k = 0; k < 4; k++) box(.4, .02, .045, M.paint(0x2c302a, .6), 0, 0, 0).position.set(d.position.x + sx * .02, H - .5 - k * .06, d.position.z + .02); }
  // rail + hanging suits: this area's suit in the middle, the others beside it
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, W - .2, 8), M.metal(0xb8b8b8, .3)); rail.rotation.z = Math.PI / 2; rail.position.set(0, 2.12, -.35); g.add(rail);
  const others = ['D', 'C', 'B', 'A'].filter(id => id !== ring.id), order = [others[0], ring.id, others[2]];
  order.forEach((id, i) => { const s = hangingSuit(id); s.position.set((i - 1) * .82, 2.06, -.35 + (i === 1 ? .08 : 0)); s.rotation.y = (i - 1) * .18; if (i !== 1) s.scale.setScalar(.92); g.add(s); });
  // boots on the floor, a bench, a little light over the needed suit
  for (const sx of [-1, 1]) { const b = box(.13, .28, .3, M.rubber(0x1d1d1d), sx * .1, .14, .25); b.rotation.y = sx * .1; }
  box(.9, .06, .32, M.paint(0x7a5a3a, .7), W / 2 - .6, .45, .5); for (const sx of [-1, 1]) box(.05, .45, .28, M.metal(0x777777, .4), W / 2 - .6 + sx * .4, .22, .5);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .12), M.emissive(0xfff2cc, 2.5).clone()); glow.position.set(0, H - .08, -.2); g.add(glow);
  // big letter + hanger on the band
  const tex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = ring.color; c.fillRect(0, 0, 256, 128); c.fillStyle = '#161616'; c.font = '900 104px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ring.id, 70, 70); picto(c, 'hanger', 180, 70, 40); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .7), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 })); plate.position.set(0, H + .45, D / 2 + .12); g.add(plate);
  const pl = box(.06, .7, .06, trim, 0, H + .1, D / 2 + .1);
  // colliders: back + side walls (walk in through the front)
  const c = Math.cos(ry), s = Math.sin(ry), at = (ox, oz) => [x + ox * c + oz * s, z - ox * s + oz * c];
  world.addBox(...at(0, -D / 2), W / 2 + .05, .12, ry); for (const sx of [-1, 1]) world.addBox(...at(sx * W / 2, 0), .12, D / 2 + .05, ry);
  const inside = at(0, -.05), front = at(0, D / 2 + 1.6);
  return { ring, group: g, x, z, ry, inside: { x: inside[0], z: inside[1] }, front: { x: front[0], z: front[1] }, glow };
}
