// The open wasteland: terrain, sky, light, wind-blown tan grass, collision and the separate zone areas.
import * as THREE from 'three';
import { M } from './materials.js';
import { A } from './assets.js';

// Separate fenced areas side by side (v0.3): the open land around camp is Level D (safe); each danger area is its
// own compound with ONE entry gate facing camp and a changing closet in front of it. level = suit level needed inside.
// (kept the name RINGS so older code keeps working: every entry is one round compound with centre cx,cz and radius r)
export const RINGS = [
  { id: 'C', name: 'yellow', r: 31, cx: -64, cz: 22, level: 2, color: '#f2c318', tint: 0xbcae7a, gate: [-64, 53] },
  { id: 'B', name: 'orange', r: 31, cx: 0, cz: -2, level: 3, color: '#ea7a1e', tint: 0x9e8467, gate: [0, 29] },
  { id: 'A', name: 'red', r: 30, cx: 64, cz: 22, level: 4, color: '#d8342a', tint: 0x6e6862, gate: [64, 52] },
];
export const ZONES = RINGS;
const DEPTH = { C: .38, B: .68, A: 1 };
export const GATE_HALF = 3.2;      // half-width of each gate opening (m)
export const WORLD_R = 122;        // walkable radius
export const CAMP = { x: 0, z: 92 };
export const TRAIL = { x: 84, z: 86 }; // Dark Grass trailhead arch at the far south-east edge
export const ringAt = (x, z) => RINGS.find(r => Math.hypot(x - r.cx, z - r.cz) < r.r) || null;
export const inRing = (r, x, z) => Math.hypot(x - r.cx, z - r.cz) < r.r;
export function zoneAt(x, z) { const r = ringAt(x, z); return r ? { level: r.level, id: r.id, ring: r } : { level: 1, id: 'safe', ring: null }; }
// 0 = calm open wasteland ... 1 = heart of the red area (drives fog, light, sound, grass, ground colour)
export function depthAt(x, z) {
  if (x > 1000 || x < -1000) return 0;
  let d = 0; for (const r of RINGS) { const k = r.r + 3 - Math.hypot(x - r.cx, z - r.cz); if (k > 0) d = Math.max(d, DEPTH[r.id] * THREE.MathUtils.smoothstep(k, 0, 10)); }
  return d;
}
// roads: camp -> each gate, and a short track from each gate to the middle of its area
export const ROADS = [
  [[0, 98], [0, 72], [0, 29], [0, 4]],
  [[-2, 71.5], [-32, 64], [-64, 58], [-64, 53], [-64, 28]],
  [[2, 71.5], [32, 64], [64, 57], [64, 52], [64, 30]],
];
export function roadDist(x, z) {
  let best = 1e9;
  for (const L of ROADS) for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return best;
}
export const roadX = () => 0; // legacy

export function heightAt(x, z) {
  if (x > 1000 || x < -1000) return 0; // building interiors / deep dark grass live far away on flat ground
  let h = .55 * Math.sin(x * .031 + 1.3) * Math.cos(z * .027) + .32 * Math.sin(x * .071 + z * .053) + .14 * Math.sin(x * .17 - z * .13) + .06 * Math.sin(x * .41 + z * .37);
  const dc = Math.hypot(x - CAMP.x, z - CAMP.z); h *= THREE.MathUtils.smoothstep(dc, 14, 26);
  h *= .25 + .75 * THREE.MathUtils.smoothstep(roadDist(x, z), 3, 8);
  for (const r of RINGS) { const g = Math.hypot(x - r.gate[0], z - r.gate[1]); h *= .2 + .8 * THREE.MathUtils.smoothstep(g, 6, 12); }
  const a = RINGS[2], ra = Math.hypot(x - a.cx, z - a.cz); h -= .5 * (1 - THREE.MathUtils.smoothstep(ra, 0, 20));
  return h;
}

export const world = {
  colliders: [], // {type:'c', x, z, r} | {type:'b', x, z, hw, hd, c, s}
  interact: [],  // tappable / proximity things
  addCircle(x, z, r) { this.colliders.push({ type: 'c', x, z, r }); },
  addBox(x, z, hw, hd, rot = 0) { this.colliders.push({ type: 'b', x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot) }); },
  // gate barriers: closed gates block the opening
  gates: {},
  // push point p (Vector3, uses x/z) out of colliders; r = body radius; prev = position before the move ({x,z})
  collide(p, r, prev) {
    prev = prev && typeof prev === 'object' ? prev : p;
    for (let it = 0; it < 2; it++) for (const c of this.colliders) {
      if (c.type === 'c') {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
        if (d < m && d > 1e-6) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
      } else {
        const dx = p.x - c.x, dz = p.z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
        const qx = Math.max(-c.hw, Math.min(lx, c.hw)), qz = Math.max(-c.hd, Math.min(lz, c.hd));
        let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), nx, nz;
        if (d >= r) continue;
        if (d < 1e-6) { const ox = c.hw - Math.abs(lx), oz = c.hd - Math.abs(lz); if (ox < oz) { nx = Math.sign(lx) * (c.hw + r); nz = lz; } else { nx = lx; nz = Math.sign(lz) * (c.hd + r); } }
        else { nx = qx + ex / d * r; nz = qz + ez / d * r; }
        p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c;
      }
    }
    // area fences: you can only cross a fence through that area's gate (and only when the gate is open)
    for (const ring of RINGS) {
      const dx = p.x - ring.cx, dz = p.z - ring.cz, d = Math.hypot(dx, dz) || 1e-6, inside0 = Math.hypot(prev.x - ring.cx, prev.z - ring.cz) < ring.r;
      const nearGate = Math.abs(p.x - ring.gate[0]) < GATE_HALF - r && p.z > ring.cz;
      if (nearGate && this.gates[ring.id] !== false) continue;
      if (inside0 && d > ring.r - r) { const k = (ring.r - r) / d; p.x = ring.cx + dx * k; p.z = ring.cz + dz * k; }
      else if (!inside0 && d < ring.r + r) { const k = (ring.r + r) / d; p.x = ring.cx + dx * k; p.z = ring.cz + dz * k; }
    }
    const d2 = Math.hypot(p.x, p.z); if (d2 > WORLD_R && Math.abs(p.x) < 1000) { p.x *= WORLD_R / d2; p.z *= WORLD_R / d2; }
  },
  // is the straight line a->b blocked by a building box (for the camera)?
  blocked(ax, az, bx, bz, y) {
    for (const c of this.colliders) {
      if (c.type !== 'b' || !c.tall) continue;
      for (let t = .15; t <= 1; t += .17) {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, dx = x - c.x, dz = z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
        if (Math.abs(lx) < c.hw + .3 && Math.abs(lz) < c.hd + .3) return t;
      }
    }
    return 1;
  },
};

export function buildTerrain(scene) {
  const S = 420, N = 140, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), tan = new THREE.Color(0xd9c49a), ash = new THREE.Color(0x8d877c);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, heightAt(x, z));
    const dp = depthAt(x, z), n = .5 + .5 * Math.sin(x * .13) * Math.sin(z * .11);
    c.copy(tan); const rg = RINGS.find(r => Math.hypot(x - r.cx, z - r.cz) < r.r + 3); if (rg) c.lerp(new THREE.Color(rg.tint), THREE.MathUtils.smoothstep(rg.r + 3 - Math.hypot(x - rg.cx, z - rg.cz), 0, 6) * .85);
    c.lerp(ash, dp * .3).multiplyScalar(.88 + n * .2); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const mat = M.ground().clone(); mat.vertexColors = true;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'terrain'; scene.add(m);
  return m;
}

export function buildSky(scene, renderer, mobile) {
  if (A.sky) { scene.background = A.sky; scene.backgroundIntensity = .75; scene.backgroundBlurriness = 0; }
  else scene.background = new THREE.Color(0xb9bcbd);
  scene.environment = A.env; scene.environmentIntensity = .75;
  scene.fog = new THREE.FogExp2(0xb4b3ab, .0085);
  const hemi = new THREE.HemisphereLight(0xd5dce2, 0x7a6a4f, .55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.7); sun.position.set(-30, 60, 25); sun.castShadow = true;
  const sc = sun.shadow.camera, R = mobile ? 22 : 30; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 160;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  return { hemi, sun };
}

// ---------- grass: world-anchored tiles of instanced tan clumps that follow the player ----------
function grassTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const bx = 8 + rnd() * 240, h = 120 + rnd() * 130, lean = (rnd() - .5) * 70, w = 2 + rnd() * 3.5;
    const l = 58 + rnd() * 22, sat = 22 + rnd() * 25, hue = 38 + rnd() * 10;
    const grd = x.createLinearGradient(0, 256, 0, 256 - h); grd.addColorStop(0, `hsl(${hue},${sat}%,${l * .55}%)`); grd.addColorStop(.5, `hsl(${hue},${sat}%,${l}%)`); grd.addColorStop(1, `hsl(${hue + 4},${sat * .8}%,${l + 10}%)`);
    x.fillStyle = grd; x.beginPath(); x.moveTo(bx - w, 256); x.quadraticCurveTo(bx + lean * .3, 256 - h * .6, bx + lean, 256 - h); x.quadraticCurveTo(bx + lean * .3 + w * .4, 256 - h * .6, bx + w, 256); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class Grass {
  constructor(scene, { perTile = 700, tile = 26, mask = () => 1 } = {}) {
    this.tile = tile; this.per = perTile; this.mask = mask; this.tiles = [];
    const quads = [], W = .75, H = .62;
    for (let k = 0; k < 3; k++) { const p = new THREE.PlaneGeometry(W, H, 1, 2); p.translate(0, H / 2, 0); p.rotateY(k * Math.PI / 3); quads.push(p); }
    const g = mergeQuads(quads);
    const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, nrm.getX(i) * .25, 1, nrm.getZ(i) * .25); // lit like the ground
    this.uni = { uTime: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ map: grassTexture(), alphaTest: .42, side: THREE.DoubleSide, roughness: .95, color: 0xffffff });
    mat.alphaToCoverage = true;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = this.uni.uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        float sway = sin(uTime * 1.6 + ip.x * .35 + ip.y * .22) * .6 + sin(uTime * 3.1 + ip.x * 1.3) * .25;
        float hh = uv.y * uv.y; transformed.x += sway * .09 * hh; transformed.z += sway * .05 * hh;`);
    };
    this.mat = mat; this.geo = g;
    for (let i = 0; i < 9; i++) {
      const im = new THREE.InstancedMesh(g, mat, perTile); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.receiveShadow = true;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(perTile * 3), 3);
      scene.add(im); this.tiles.push({ im, tx: 1e9, tz: 1e9 });
    }
  }
  fill(t, tx, tz) {
    t.tx = tx; t.tz = tz; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    let seed = (tx * 73856093 ^ tz * 19349663) >>> 0 || 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    let n = 0;
    for (let i = 0; i < this.per; i++) {
      const x = (tx + rnd()) * this.tile, z = (tz + rnd()) * this.tile, keep = rnd(), sc = .7 + rnd() * .75, rot = rnd() * 6.28, cv = rnd();
      const dens = this.mask(x, z); if (keep > dens) continue;
      const dp = depthAt(x, z);
      p.set(x, heightAt(x, z) - .03, z); q.setFromAxisAngle(up, rot); s.set(sc * (1 + rnd() * .3), sc * (1 - dp * .35), sc);
      m.compose(p, q, s); t.im.setMatrixAt(n, m);
      if (this.tint) this.tint(x, z, cv, c, s); else c.setHSL(.11 + cv * .02, .32 - dp * .2, .62 + cv * .14 - dp * .12);
      if (this.tint) { m.compose(p, q, s); t.im.setMatrixAt(n, m); }
      t.im.setColorAt(n, c); n++;
    }
    t.im.count = n; t.im.instanceMatrix.needsUpdate = true; t.im.instanceColor.needsUpdate = true;
  }
  update(dt, pos) {
    this.uni.uTime.value += dt;
    const cx = Math.floor(pos.x / this.tile), cz = Math.floor(pos.z / this.tile), want = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) want.push([cx + i, cz + j]);
    const free = this.tiles.filter(t => !want.some(([a, b]) => a === t.tx && b === t.tz));
    for (const [a, b] of want) if (!this.tiles.some(t => t.tx === a && t.tz === b)) this.fill(free.pop(), a, b);
  }
}
function mergeQuads(list) {
  const pos = [], nrm = [], uv = [], idx = []; let off = 0;
  for (const g of list) { const n = g.attributes.position.count; pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) idx.push(i + off); off += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
