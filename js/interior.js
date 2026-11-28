// Building interiors, built on demand far away from the open world (x >= 2000) so only one is ever drawn.
// Each ruin gets 2-3 rooms off a front corridor: offices/storage or an old rusted laboratory. Optional Level A guard
// blocks the doorway of the last room. Returns colliders (added only while inside), items, lights and flicker parts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { M } from './materials.js';
import { rng, signTexture } from './build.js';
import { makePickup, glowSprite, KINDS } from './pickups.js';

const H = 3.1, T = .2, DOOR = 1.3;
function scaleUV(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
let signMat = null;

export function buildInterior(spec, X0, Z0) {
  const R = rng(spec.seed * 7 + 11), group = new THREE.Group(); group.position.set(X0, 0, Z0); group.userData.keep = true; group.visible = false;
  const W = THREE.MathUtils.clamp(spec.w - .6, 7.5, 16), D = THREE.MathUtils.clamp(spec.d - .6, 6.5, 11), lab = !!spec.lab;
  const n = W >= 12.5 ? 3 : 2, rw = W / n, doorZ = D / 2 - 1.3, ex = n === 3 ? 0 : -W / 4;
  const colliders = [], fl = [], items = [], lights = [];
  const wallMat = M.concrete(lab ? 0x8d9286 : 0x9a9082), trimMat = M.rust(lab ? 0x9aa69a : 0xa08e7a);
  const add = (geo, mat, x, y, z, ry = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const boxC = (x, z, hw, hd, tall = true) => colliders.push({ type: 'b', x: X0 + x, z: Z0 + z, hw, hd, c: 1, s: 0, tall });
  const wall = (x0, z0, x1, z1, collide = true, h = H, y0 = 0) => { // axis-aligned wall segment
    const len = Math.hypot(x1 - x0, z1 - z0); if (len < .05) return; const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const g = scaleUV(new THREE.BoxGeometry(alongX ? len : T, h, alongX ? T : len), len / 2.6, h / 2.6);
    add(g, wallMat, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, 0, false);
    if (collide) boxC((x0 + x1) / 2, (z0 + z1) / 2, alongX ? len / 2 : T / 2, alongX ? T / 2 : len / 2);
  };
  // floor, ceiling
  const floor = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(W, D), W / 3, D / 3), M.concrete2(lab ? 0x8d918a : 0x8a847a)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  const ceil = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(W, D), W / 3, D / 3), M.concrete(0x77736c)); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);
  // outer walls; front wall has the way out
  wall(-W / 2, -D / 2, W / 2, -D / 2); wall(-W / 2, -D / 2, -W / 2, D / 2); wall(W / 2, -D / 2, W / 2, D / 2);
  wall(-W / 2, D / 2, ex - DOOR / 2, D / 2); wall(ex + DOOR / 2, D / 2, W / 2, D / 2); wall(ex - DOOR / 2, D / 2, ex + DOOR / 2, D / 2, false, H - 2.3, 2.3);
  boxC(ex, D / 2 + .95, .9, .1); boxC(ex - .78, D / 2 + .45, .06, .5); boxC(ex + .78, D / 2 + .45, .06, .5);
  const day = new THREE.Mesh(new THREE.PlaneGeometry(DOOR + .2, 2.4), new THREE.MeshBasicMaterial({ color: 0xe9e2cf, fog: false })); day.position.set(ex, 1.2, D / 2 + .6); day.rotation.y = Math.PI; group.add(day);
  const dayGlow = glowSprite('#fff4d6', 3.2, .35); dayGlow.position.set(ex, 1.2, D / 2 - .2); group.add(dayGlow);
  // partitions with doorways near the corridor
  const bx = []; for (let k = 1; k < n; k++) { const x = -W / 2 + k * rw; bx.push(x); wall(x, -D / 2, x, doorZ - DOOR / 2); wall(x, doorZ + DOOR / 2, x, D / 2); wall(x, doorZ - DOOR / 2, x, doorZ + DOOR / 2, false, H - 2.3, 2.3); }
  // windows (pale daylight, boarded in places) on the back wall
  for (let r = 0; r < n; r++) { const cx = -W / 2 + (r + .5) * rw; const win = add(new THREE.PlaneGeometry(1.1, .9), new THREE.MeshBasicMaterial({ color: 0xcfd3cf, fog: false }), cx, 1.9, -D / 2 + T / 2 + .01, 0, false); if (R() < .6) for (let b = 0; b < 2; b++) { const p = add(new THREE.BoxGeometry(1.3, .12, .04), M.paint(0x5e4a36, .9), cx, 1.7 + b * .4, -D / 2 + T / 2 + .04, 0, false); p.rotation.z = (R() - .5) * .4; } }
  // each room: ceiling light + props
  const tubeMat = (flick) => { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: lab ? 0xd8ffe8 : 0xfff0cc, emissiveIntensity: 1.6, roughness: .4 }); if (flick) fl.push({ m, base: 1.6, ph: R() * 10 }); return m; };
  const guardRoom = spec.guard ? n - 1 : -1;
  const spots = []; // free floor spots for collectibles: [x,z,room,y]
  for (let r = 0; r < n; r++) {
    const x0 = -W / 2 + r * rw, x1 = x0 + rw, cx = (x0 + x1) / 2, flick = lab ? R() < .75 : R() < .25;
    add(new THREE.BoxGeometry(1.1, .06, .14), tubeMat(flick), cx, H - .05, -.3, 0, false);
    if (r === (n === 3 ? 1 : 0) || r === n - 1) lights.push({ x: cx, y: H - .5, z: r === n - 1 ? -D / 4 : 0, flick: flick && r !== 0, color: lab ? 0xc8ffe0 : 0xffe2b0 });
    if (lab || (spec.labRoom === r)) labRoom(r, x0, x1, cx); else ruinRoom(r, x0, x1, cx);
    for (let k = 0; k < 4; k++) { const gx = k % 2, gz = k >> 1, cw = (rw - 1.8) / 2, cd = (D - 4) / 2; spots.push([x0 + .9 + cw * (gx + .2 + R() * .6), -D / 2 + 1.6 + cd * (gz + .2 + R() * .6), r, 0]); }
    // light shaft from a hole in the roof (plain rooms)
    if (!lab && R() < .45) { const hx = cx + (R() - .5) * (rw - 2), hz = -D / 4 + (R() - .5); add(new THREE.PlaneGeometry(1.2, .9), new THREE.MeshBasicMaterial({ color: 0xf2eee2, fog: false }), hx, H - .02, hz, 0, false).rotation.x = Math.PI / 2; const sh = add(new THREE.CylinderGeometry(.5, .9, H, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6dd, transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), hx, H / 2, hz, 0, false); sh.castShadow = false; }
  }
  // trefoil warning signs on walls
  signMat = signMat || new THREE.MeshStandardMaterial({ map: signTexture('sq'), roughness: .7, metalness: .2 });
  for (let k = 0; k < (lab ? 3 : 1); k++) { const sx = -W / 2 + (k + .5) * (W / (lab ? 3 : 1)); add(new THREE.PlaneGeometry(.5, .5), signMat, sx + .6, 1.6, -D / 2 + T / 2 + .02, 0, false); }

  function labRoom(r, x0, x1, cx) {
    const benchMat = M.paint(0x46504a, .75), steel = M.rust(0x9aa59c), glass = M.lens(), side = r === 0 ? -1 : 1, hood = rw > 4.4 && R() < .8;
    const len = hood ? Math.min(rw - 3, 3.2) : Math.min(rw - 1.2, 3.2); cx = hood ? cx + side * .7 : cx;
    // long bench on the back wall
    add(new THREE.BoxGeometry(len, .06, .8), benchMat, cx, .9, -D / 2 + .55); add(new THREE.BoxGeometry(len - .1, .75, .7), steel, cx, .45, -D / 2 + .52);
    boxC(cx, -D / 2 + .55, len / 2, .42, false);
    for (let k = 0; k < 4; k++) { const fx = cx - len / 2 + .3 + R() * (len - .6); // flasks + beakers
      if (R() < .5) { add(new THREE.SphereGeometry(.09, 12, 10), glass, fx, 1.02, -D / 2 + .45 + R() * .3); add(new THREE.CylinderGeometry(.025, .025, .16, 8), glass, fx, 1.15, -D / 2 + .45); }
      else { const b = add(new THREE.CylinderGeometry(.06, .06, .16, 12, 1, true), glass, fx, 1.01, -D / 2 + .5 + R() * .2); if (R() < .4) { b.rotation.z = Math.PI / 2; b.position.y = .99; } } }
    // little green liquid in one jar (kid-safe glow)
    add(new THREE.CylinderGeometry(.05, .05, .07, 12), M.emissive(0x7dff9a, .9), cx - len / 2 + .5, .98, -D / 2 + .4);
    // broken old monitor with a flickering screen
    add(new THREE.BoxGeometry(.5, .42, .4), M.paint(0xb9b3a0, .6), cx + len / 2 - .45, 1.14, -D / 2 + .42);
    const scr = new THREE.MeshStandardMaterial({ color: 0x051008, emissive: 0x5dff8a, emissiveIntensity: .7 }); fl.push({ m: scr, base: .7, ph: R() * 9 });
    add(new THREE.PlaneGeometry(.38, .28), scr, cx + len / 2 - .45, 1.16, -D / 2 + .63);
    // microscope
    const mx = cx - len / 2 + 1.1; add(new THREE.BoxGeometry(.18, .04, .24), M.paint(0x2b2b2b, .4), mx, .95, -D / 2 + .5); add(new THREE.CylinderGeometry(.02, .02, .3, 8), M.paint(0x2b2b2b, .4), mx, 1.1, -D / 2 + .42); add(new THREE.CylinderGeometry(.03, .025, .2, 10), M.metal(0xc0c0c0, .3), mx, 1.2, -D / 2 + .5).rotation.x = .5;
    // shelf rack with jars on a side wall
    const wx = side < 0 ? x0 + .35 : x1 - .35;
    {
      const rz = -D / 2 + 2.2; for (let s = 0; s < 4; s++) add(new THREE.BoxGeometry(.4, .04, 1.5), steel, wx, .3 + s * .5, rz);
      for (const dz of [-.72, .72]) add(new THREE.BoxGeometry(.04, 1.9, .04), steel, wx, .95, rz + dz);
      for (let k = 0; k < 7; k++) { const jy = .4 + Math.floor(R() * 4) * .5, jz = rz + (R() - .5) * 1.3; add(new THREE.CylinderGeometry(.06, .06, .16, 10), glass, wx, jy, jz); if (R() < .5) add(new THREE.CylinderGeometry(.045, .045, .09, 10), M.paint([0x7a9a5a, 0xa88a4a, 0x6a8aa0][k % 3], .3), wx, jy - .03, jz); }
      boxC(wx, rz, .25, .78, false);
    }
    // fume hood or big rusty machine in a corner of rooms that have space
    if (hood) {
      const hx = side < 0 ? x1 - .7 : x0 + .7, hz = -D / 2 + .55;
      if (R() < .5) { add(new THREE.BoxGeometry(1.2, 2.2, .9), M.rust(0x8f9a90), hx, 1.1, hz); add(new THREE.PlaneGeometry(1, .8), M.visor(), hx, 1.4, hz + .46); }
      else { add(new THREE.BoxGeometry(1.1, 1.6, .8), M.rust(0xa8a090), hx, .8, hz); for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(.07, .07, .03, 14), M.paint(0xe8e2d0, .4), hx - .3 + k * .3, 1.2, hz + .41).rotation.x = Math.PI / 2; const lamp = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff4422, emissiveIntensity: 1 }); fl.push({ m: lamp, base: 1, ph: R() * 5, blink: true }); add(new THREE.SphereGeometry(.035, 8, 6), lamp, hx + .35, 1.45, hz + .41); }
      boxC(hx, hz, .62, .48, false);
    }
    // toppled stool, cables, papers, a puddle
    const st = add(new THREE.CylinderGeometry(.18, .18, .05, 12), steel, cx + (R() - .5) * 1.5, .18, -.2 + (R() - .5)); st.rotation.z = 1.4;
    const curve = new THREE.CatmullRomCurve3([0, 1, 2, 3].map(i => new THREE.Vector3(cx - 1 + i * .7, .02, -D / 2 + 1.1 + Math.sin(i * 2 + r) * .4)));
    add(new THREE.TubeGeometry(curve, 20, .02, 5), M.rubber(0x1a1a1a), 0, 0, 0, 0, false);
    papers(cx, 5); puddle(cx + (R() - .5) * 2, -.5 + (R() - .5));
  }
  function ruinRoom(r, x0, x1, cx) {
    const side = R() < .5 ? -1 : 1, wx = side < 0 ? x0 + .3 : x1 - .3;
    // locker row on a side wall
    const lz = -D / 2 + 1.1; for (let k = 0; k < 3; k++) { const z = lz + k * .55; add(new THREE.BoxGeometry(.5, 1.9, .5), M.paint(0x5b6656, .6, .3), wx, .95, z); if (R() < .4) { const d = add(new THREE.BoxGeometry(.03, 1.8, .48), M.paint(0x5b6656, .6, .3), wx - side * .45, .95, z + .2); d.rotation.y = side * 1.2; } }
    boxC(wx, lz + .55, .28, .85, false);
    // desk + chair or crates
    if (R() < .55) { const dx = cx + (R() - .5), dz = -D / 2 + .7; add(new THREE.BoxGeometry(1.4, .06, .7), M.paint(0x6b5338, .8), dx, .75, dz); for (const sx of [-1, 1]) add(new THREE.BoxGeometry(.05, .75, .65), M.rust(0x8a7a6a), dx + sx * .65, .37, dz); boxC(dx, dz, .72, .38, false);
      const ch = add(new THREE.BoxGeometry(.45, .06, .45), M.paint(0x3a3a3a, .7), dx + .3, .25, dz + .9); ch.rotation.set(1.3, .5, 0); papers(dx, 3); }
    else { for (let k = 0; k < 3; k++) { const s = .5 + R() * .2, c = add(new THREE.BoxGeometry(s, s, s), M.paint(0x7a6142, .9), cx - .6 + k * .65 + (R() - .5) * .2, s / 2 + (k === 2 ? .55 : 0), -D / 2 + .6); c.rotation.y = R(); } boxC(cx, -D / 2 + .6, 1.1, .4, false); }
    // rusty barrel, toppled filing cabinet, rubble
    const bxp = side < 0 ? x1 - .6 : x0 + .6; add(new THREE.CylinderGeometry(.3, .3, .9, 16), M.rust(0x9a6a4a), bxp, .45, -D / 2 + .6); boxC(bxp, -D / 2 + .6, .32, .32, false);
    if (R() < .6) { const fc = add(new THREE.BoxGeometry(.5, 1.3, .6), M.paint(0x6f7470, .5, .3), cx + (R() - .5) * 1.5, .25, .2); fc.rotation.set(0, R() * 3, Math.PI / 2); }
    for (let k = 0; k < 6; k++) { const g = new THREE.DodecahedronGeometry(.12 + R() * .25, 0); g.scale(1, .5, 1); add(g, wallMat, x0 + .6 + R() * (rw - 1.2), .05, -D / 2 + 1 + R() * (D - 3)); }
    papers(cx, 3); if (R() < .4) puddle(cx, 0);
  }
  function papers(cx, k) { for (let i = 0; i < k; i++) { const p = add(new THREE.PlaneGeometry(.21, .3), M.paint(0xe8e2cf, .9), cx + (R() - .5) * 2.4, .012 + i * .001, -D / 2 + 1 + R() * (D - 3), 0, false); p.rotation.set(-Math.PI / 2, 0, R() * 6); } }
  function puddle(x, z) { const p = add(new THREE.CircleGeometry(.5 + R() * .4, 20), new THREE.MeshStandardMaterial({ color: 0x1d1e1c, roughness: .05, metalness: .2 }), x, .01, z, 0, false); p.rotation.x = -Math.PI / 2; p.scale.x = 1.4; }

  // collectibles: gas masks / oxygen tanks around; GP-5s favour labs and the guarded room
  const want = [];
  want.push(R() < .5 ? 'gasmask' : 'oxygen');
  if (lab) want.push('gp5', R() < .5 ? 'oxygen' : 'gasmask');
  if (R() < .5) want.push(R() < .35 ? 'gp5' : 'gasmask');
  if (spec.guard) want.push('gp5', 'oxygen');
  const used = new Set();
  want.forEach((kind, k) => {
    const pool = spots.filter((s, i) => !used.has(i) && (spec.guard && k >= want.length - 2 ? s[2] === guardRoom : s[2] !== guardRoom || !spec.guard));
    const inRoom = r => [...used].filter(i => spots[i][2] === r).length, low = Math.min(...pool.map(p => inRoom(p[2]))), best = pool.filter(p => inRoom(p[2]) === low); // spread across rooms
    const pick = best.length ? best[Math.floor(R() * best.length)] : spots[k % spots.length]; used.add(spots.indexOf(pick));
    const root = new THREE.Group(); root.position.set(pick[0], 0, pick[1]); const m = makePickup(kind); m.scale.setScalar(1.5); m.rotation.y = R() * 6; root.add(m);
    const gl = glowSprite(KINDS[kind].color, 1.3, .55); gl.position.y = .25; root.add(gl); group.add(root);
    const iid = spec.id + '_' + k; items.push({ id: iid, baseId: iid, gen: 1, kind, x: X0 + pick[0], z: Z0 + pick[1], root, glow: gl, room: pick[2] });
  });
  // merge the static meshes that share a material (keeps an interior to a few dozen draw calls on phones)
  const buckets = new Map(), itemRoots = new Set(items.map(i => i.root));
  for (const m of [...group.children]) { if (!m.isMesh || itemRoots.has(m)) continue; const k = m.material.uuid; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(m); }
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map(m => { m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); return g; });
    const merged = mergeGeometries(geos); if (!merged) continue; geos.forEach(g => g.dispose());
    const mm = new THREE.Mesh(merged, list[0].material); mm.castShadow = list.some(m => m.castShadow); mm.receiveShadow = true; group.add(mm); list.forEach(m => group.remove(m));
  }
  group.traverse(o => { o.castShadow = false; }); // lit by point lights; the dim sun's shadows aren't worth the draw calls indoors
  const guard = spec.guard ? { block: { x: X0 + bx[n - 2], z: Z0 + doorZ }, aside: { x: X0 + bx[n - 2] + 1.1, z: Z0 + doorZ - 1.5 }, face: -Math.PI / 2 } : null;
  return { group, colliders, items, lights: lights.map(l => ({ ...l, x: X0 + l.x, z: Z0 + l.z })), fl, guard, lab, W, D,
    entry: { x: X0 + ex, z: Z0 + D / 2 - 1.1, heading: Math.PI }, exitAt: { x: X0 + ex, z: Z0 + D / 2 + .05 } };
}
