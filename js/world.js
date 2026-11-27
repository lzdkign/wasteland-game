// The open wasteland: terrain, sky, light, wind-blown tan grass, collision and the zone rings.
import * as THREE from 'three';
import { M } from './materials.js';
import { A } from './assets.js';

// Zone rings around the old reactor at (0,0). level = suit level needed inside the ring.
export const RINGS = [
  { id: 'C', r: 62, level: 2, color: '#f2c318', gate: [0, 62] },
  { id: 'B', r: 40, level: 3, color: '#ea7a1e', gate: [0, 40] },
  { id: 'A', r: 20, level: 4, color: '#d8342a', gate: [0, 20] },
];
export const GATE_HALF = 3.2;      // half-width of each gate opening (m)
export const WORLD_R = 122;        // walkable radius
export const CAMP = { x: 0, z: 92 };
export function zoneAt(x, z) { const d = Math.hypot(x, z); let lv = 1, id = 'safe'; for (const r of RINGS) if (d < r.r) { lv = r.level; id = r.id; } return { level: lv, id, d }; }
// 0 = calm outer wasteland ... 1 = heart of the red zone (drives fog, light, sound, grass)
export function depthAt(x, z) { const d = Math.hypot(x, z); return THREE.MathUtils.clamp((70 - d) / 58, 0, 1); }

export function heightAt(x, z) {
  let h = .55 * Math.sin(x * .031 + 1.3) * Math.cos(z * .027) + .32 * Math.sin(x * .071 + z * .053) + .14 * Math.sin(x * .17 - z * .13) + .06 * Math.sin(x * .41 + z * .37);
  const dc = Math.hypot(x - CAMP.x, z - CAMP.z); h *= THREE.MathUtils.smoothstep(dc, 14, 26);
  const road = Math.abs(x - roadX(z)); if (z > 8 && z < 95) h *= .25 + .75 * THREE.MathUtils.smoothstep(road, 3, 8);
  const r = Math.hypot(x, z); h -= .6 * (1 - THREE.MathUtils.smoothstep(r, 0, 26));
  return h;
}
export const roadX = z => Math.sin(z * .045) * 3.2;

export const world = {
  colliders: [], // {type:'c', x, z, r} | {type:'b', x, z, hw, hd, c, s}
  interact: [],  // tappable / proximity things
  addCircle(x, z, r) { this.colliders.push({ type: 'c', x, z, r }); },
  addBox(x, z, hw, hd, rot = 0) { this.colliders.push({ type: 'b', x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot) }); },
  // gate barriers: closed gates block the opening
  gates: {},
  // push point p (Vector3, uses x/z) out of colliders; r = body radius; prevD = distance to centre before the move
  collide(p, r, prevD) {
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
    // ring fences: you can only cross a ring through its gate (and only when the gate is open)
    const d = Math.hypot(p.x, p.z);
    for (const ring of RINGS) {
      const inside0 = prevD < ring.r, gx = ring.gate[0], gz = ring.gate[1];
      const nearGate = Math.abs(p.x - gx) < GATE_HALF - r && p.z > 0;
      const open = nearGate && this.gates[ring.id] !== false;
      if (open) continue;
      if (inside0 && d > ring.r - r) { const k = (ring.r - r) / d; p.x *= k; p.z *= k; }
      else if (!inside0 && d < ring.r + r) { const k = (ring.r + r) / Math.max(d, 1e-6); p.x *= k; p.z *= k; }
    }
    const d2 = Math.hypot(p.x, p.z); if (d2 > WORLD_R) { p.x *= WORLD_R / d2; p.z *= WORLD_R / d2; }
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
    c.copy(tan).lerp(ash, dp * .75).multiplyScalar(.88 + n * .2); col.set([c.r, c.g, c.b], i * 3);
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
      c.setHSL(.11 + cv * .02, .32 - dp * .2, .62 + cv * .14 - dp * .12); t.im.setColorAt(n, c); n++;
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
