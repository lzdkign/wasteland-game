// Shared guidance: a flowing sparkle trail on the ground, a tall beam at the destination,
// and a screen-edge HUD pointer from the projected target (no yaw/atan2 compass math).
//
// Root arrow bug: the old ground-arrow mesh tip sat on local -Z after rotateX(-PI/2), but
// rotation.y = atan2(dx, dz) aims local -Z at *minus* the target (Three.js lookAt also aims
// +Z, not -Z). Hunt compensated with atan2(-dx, -dz); puppy/danger did not, so the HUD and
// the ground arrow disagreed and often pointed backward. This system drops those arrows.
import * as THREE from 'three';
import { heightAt, zoneAt, RINGS } from './world.js';
import { iconURL } from './icons.js';

const PRI = { danger: 4, hunt: 3, puppy: 2, closet: 1 };
const MAX = 28, SPACE = 1.7;

function sparkTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.35, 'rgba(255,220,80,.95)'); g.addColorStop(1, 'rgba(255,180,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function beamMesh(color) {
  const g = new THREE.Group(); g.visible = false; g.renderOrder = 5;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.28, .7, 36, 10, 1, true), mat);
  beam.position.y = 18; g.add(beam); g.userData.beam = beam;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .06, 24, 1, true), mat.clone());
  ring.position.y = .04; g.add(ring); g.userData.ring = ring;
  return g;
}

// Walk a polyline: points [{x,z}, ...] starting at the explorer.
export function routeTo(from, to, ctx, { needSuit = false, level = 0 } = {}) {
  const pts = [], push = (x, z) => { const last = pts[pts.length - 1]; if (!last || Math.hypot(last.x - x, last.z - z) > 1) pts.push({ x, z }); };
  push(from.x, from.z);
  const hz = zoneAt(from.x, from.z), tz = zoneAt(to.x, to.z);
  if (hz.ring && hz.ring !== tz.ring) push(hz.ring.gate[0], hz.ring.gate[1]);
  if (tz.ring && hz.ring !== tz.ring) {
    if (needSuit && ctx.area && ctx.area.closets && (ctx.hero.level || 0) < (level || tz.level || 0)) {
      const c = ctx.area.closets.find(c => c.ring === tz.ring || (c.ring && c.ring.id === tz.id));
      if (c) push((c.front || c.inside).x, (c.front || c.inside).z);
    }
    push(tz.ring.gate[0], tz.ring.gate[1]);
  }
  push(to.x, to.z);
  return pts;
}

// Screen-edge (or on-screen) pointer from a projected world point. Angle: 0 = up, clockwise CSS.
export function screenPointer(world, camera, originWorld) {
  const cam = camera, w = innerWidth, h = innerHeight;
  const local = world.clone().applyMatrix4(cam.matrixWorldInverse);
  const behind = local.z >= 0;
  const ndc = local.clone().applyMatrix4(cam.projectionMatrix);
  let nx = ndc.x, ny = ndc.y; if (behind) { nx = -nx; ny = -ny; }
  const sx = (nx * .5 + .5) * w, sy = (-ny * .5 + .5) * h;
  let ox = w / 2, oy = h / 2;
  if (originWorld) {
    const o = originWorld.clone().applyMatrix4(cam.matrixWorldInverse);
    if (o.z < 0) {
      const on = o.clone().applyMatrix4(cam.projectionMatrix);
      ox = (on.x * .5 + .5) * w; oy = (-on.y * .5 + .5) * h;
    }
  }
  const padL = 52, padR = 52, padT = 70, padB = 120;
  const minX = padL, maxX = w - padR, minY = padT, maxY = h - padB;
  const onScreen = !behind && sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
  const dx = sx - ox, dy = sy - oy;
  const ang = Math.atan2(dx || 0, -(dy || (behind ? 1 : -1)));
  if (onScreen) return { x: sx, y: sy, onScreen: true, behind: false, ang, sx, sy };
  let vx = dx, vy = dy; if (Math.abs(vx) < .001 && Math.abs(vy) < .001) { vx = 0; vy = -1; }
  let t = 1e9;
  if (vx > 0) t = Math.min(t, (maxX - ox) / vx);
  if (vx < 0) t = Math.min(t, (minX - ox) / vx);
  if (vy > 0) t = Math.min(t, (maxY - oy) / vy);
  if (vy < 0) t = Math.min(t, (minY - oy) / vy);
  if (!Number.isFinite(t) || t < 0) t = 0;
  return { x: ox + vx * t, y: oy + vy * t, onScreen: false, behind, ang, sx, sy };
}

export const Guide = {
  srcs: Object.create(null), t: 0, built: false,
  build(ctx) {
    if (this.built) return this; this.built = true; this.ctx = ctx;
    const tex = sparkTex();
    this.dots = [];
    for (let i = 0; i < MAX; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffe066, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.visible = false; s.renderOrder = 5; s.scale.setScalar(1.1); ctx.scene.add(s); this.dots.push(s);
    }
    this.beam = beamMesh(0xffe066); ctx.scene.add(this.beam);
    const ico = this.ico = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, transparent: true, depthWrite: false, fog: false, sizeAttenuation: false }));
    ico.scale.set(.11, .11, 1); ico.position.y = 10; ico.visible = false; ico.renderOrder = 6; this.beam.add(ico);
    const el = this.el = document.createElement('div'); el.id = 'guideptr'; el.innerHTML = '<i></i>'; document.body.appendChild(el);
    this.pic = el.querySelector('i');
    ctx.guide = this;
    return this;
  },
  set(id, from, to, opts = {}) {
    if (!to) return this.clear(id);
    const path = opts.path || routeTo(from, to, this.ctx, opts);
    this.srcs[id] = { id, pri: PRI[id] || 1, from, to, path, color: opts.color || 0xffe066, icon: opts.icon || 'play', t: this.t };
  },
  clear(id) { if (id) delete this.srcs[id]; else this.srcs = Object.create(null); },
  active() { let best = null; for (const s of Object.values(this.srcs)) if (!best || s.pri > best.pri) best = s; return best; },
  // points along the active path, equally spaced, for tests and drawing
  samples(path, n, phase = 0) {
    const seg = []; let len = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.z - a.z);
      seg.push({ a, b, d, len }); len += d;
    }
    if (len < .4) return { pts: [], len, seg };
    const pts = [];
    for (let i = 0; i < n; i++) {
      let s = ((i + .5) / n + phase) % 1; if (s < 0) s += 1;
      let u = s * len;
      for (const g of seg) {
        if (u <= g.d || g === seg[seg.length - 1]) {
          const t = g.d < 1e-6 ? 0 : Math.min(1, u / g.d), x = g.a.x + (g.b.x - g.a.x) * t, z = g.a.z + (g.b.z - g.a.z) * t;
          pts.push({ x, z, dx: g.b.x - g.a.x, dz: g.b.z - g.a.z, t: s });
          break;
        }
        u -= g.d;
      }
    }
    return { pts, len, seg };
  },
  present(dt, ctx) {
    this.t += dt; const a = this.active(), cam = ctx.camera, hero = ctx.hero && ctx.hero.pos;
    if (!a || !hero || ctx.realm !== 'world') { this.hide(); return null; }
    const path = a.path && a.path.length ? a.path : routeTo(a.from || hero, a.to, ctx, a);
    // refresh start to the boy each frame so the trail follows him
    if (path[0]) { path[0] = { x: hero.x, z: hero.z }; }
    const dest = path[path.length - 1];
    const col = new THREE.Color(a.color);
    const phase = this.t * 0.18; // sparkles flow toward the destination (increasing s)
    const counted = this.samples(path, 1, 0);
    const { pts, len } = this.samples(path, Math.min(MAX, Math.max(6, Math.round(counted.len / SPACE) + 2)), phase);
    this.dots.forEach((s, i) => {
      const p = pts[i];
      if (!p) { s.visible = false; return; }
      s.visible = true; s.position.set(p.x, heightAt(p.x, p.z) + .18, p.z);
      s.material.color.copy(col);
      s.material.opacity = 0.35 + 0.65 * p.t; // brighter nearer the goal
      const sc = 0.7 + 0.9 * p.t; s.scale.setScalar(sc);
    });
    // destination beam
    this.beam.visible = true; this.beam.position.set(dest.x, heightAt(dest.x, dest.z), dest.z);
    this.beam.userData.beam.material.color.copy(col);
    this.beam.userData.beam.material.opacity = .22 + .16 * Math.sin(this.t * 3);
    this.beam.userData.ring.material.color.copy(col);
    this.beam.userData.ring.scale.setScalar(1 + .15 * Math.sin(this.t * 4));
    this.ico.visible = true; this.ico.position.y = 9.4 + Math.sin(this.t * 2.2) * .25;
    if (this.ico.userData.icon !== a.icon) {
      const tex = new THREE.TextureLoader().load(iconURL(a.icon, { bg: '#' + col.getHexString(), ring: '#161616', size: 128 }));
      tex.colorSpace = THREE.SRGBColorSpace; this.ico.material.map = tex; this.ico.material.needsUpdate = true; this.ico.userData.icon = a.icon;
    }
    // HUD from the *next* useful point (first waypoint ahead, else destination)
    let aim = dest;
    for (let i = 1; i < path.length; i++) {
      if (Math.hypot(hero.x - path[i].x, hero.z - path[i].z) > 2.2) { aim = path[i]; break; }
    }
    cam.updateMatrixWorld();
    const world = new THREE.Vector3(aim.x, heightAt(aim.x, aim.z) + 1.2, aim.z);
    const ptr = screenPointer(world, cam, new THREE.Vector3(hero.x, hero.y + 1, hero.z));
    this.el.classList.add('on');
    this.el.style.transform = `translate(${ptr.x}px,${ptr.y}px) translate(-50%,-50%) rotate(${ptr.ang}rad)`;
    this.el.style.setProperty('--c', '#' + col.getHexString());
    this._dbg = { path, dest, aim, ptr, pts, color: a.color, id: a.id };
    return this._dbg;
  },
  hide() {
    this.dots.forEach(s => s.visible = false); this.beam.visible = false; this.ico.visible = false;
    if (this.el) this.el.classList.remove('on'); this._dbg = null;
  },
  debug() { return this._dbg; },
};
export default Guide;
