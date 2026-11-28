// Area: the open wasteland around the old reactor. Add new areas as their own file and list them in areas/index.js.
import * as THREE from 'three';
import { ruin, Signs, fences, gate, road, tent, pictoSign, prop, sandbags, rng, changingCloset } from '../build.js';
import { heightAt, RINGS, CAMP, world, depthAt, roadDist, ringAt, inRing, TRAIL } from '../world.js';
import { M } from '../materials.js';

// [x, z, w, d, floors, ry, tilt, damage] — open land (Level D) has a few tidy ruins; each area gets more broken.
const RUINS = [
  // open land around camp (D)
  [-40, 97, 10, 8, 2, .3, .03, .25], [36, 104, 12, 9, 3, -.2, .05, .3], [-98, 40, 9, 9, 2, .8, .05, .3], [96, 62, 12, 10, 3, .1, .05, .3],
  [-34, -52, 10, 10, 3, -.3, .06, .35], [34, -56, 12, 9, 3, .5, .06, .35], [-92, -26, 12, 9, 3, 1.2, .06, .35], [92, -22, 10, 12, 2, .4, .05, .35], [0, -70, 12, 9, 3, 0, .05, .35],
  // yellow area C
  [-76, 14, 10, 8, 3, .2, .08, .5], [-50, 12, 9, 8, 3, -.3, .09, .5], [-66, -1, 11, 9, 3, .5, .1, .55],
  // orange area B
  [-14, -9, 9, 8, 3, .3, .15, .7], [14, -8, 10, 8, 4, -.5, .17, .75], [0, -20, 9, 8, 3, .1, .14, .7],
];

export function build(scene, ctx) {
  const R = rng(4242), signs = new Signs();
  road(scene);
  // every building can be entered: lab = old rusted laboratory, guard = Level A crew member blocks the back room
  const META = { 1: { labRoom: 1 }, 2: { lab: 1 }, 3: { guard: 1 }, 4: { lab: 1, guard: 1 }, 6: { lab: 1 }, 7: { guard: 1 }, 8: { lab: 1, guard: 1 }, 9: { labRoom: 0 }, 10: { lab: 1 }, 11: { guard: 1 }, 12: { lab: 1 }, 13: { lab: 1, guard: 1 }, 15: { lab: 1, guard: 1 } };
  const buildings = [];
  const addB = (o, seed) => { const g = ruin(scene, { ...o, floors: o.floors, seed }); const i = buildings.length, dx = g.userData.doorX, c = Math.cos(o.ry), s = Math.sin(o.ry), at = (lx, lz) => ({ x: o.x + lx * c + lz * s, z: o.z - lx * s + lz * c });
    buildings.push({ id: 'b' + i, seed, ...o, ...(META[i] || {}), door: at(dx, o.d / 2), trig: at(dx, o.d / 2 + .6), out: at(dx, o.d / 2 + 1.9), outHeading: o.ry }); };
  for (const [x, z, w, d, f, ry, t, dmg] of RUINS) addB({ x, z, w, d, floors: f, ry, tilt: t, dmg }, Math.round(x * 13 + z * 7 + 1000));
  // the old reactor building + chimney: heart of the red area A
  const RA = RINGS.find(r => r.id === 'A');
  addB({ x: RA.cx, z: RA.cz - 10, w: 18, d: 11, floors: 5, ry: .1, tilt: .05, dmg: .95 }, 777);
  addB({ x: RA.cx - 13, z: RA.cz + 4, w: 7, d: 7, floors: 2, ry: .6, tilt: .2, dmg: .9 }, 778);
  const SX = RA.cx + 12, SZ = RA.cz + 2;
  const stack = new THREE.Group(); stack.position.set(SX, heightAt(SX, SZ) - .5, SZ); stack.rotation.set(.12, 0, -.09); scene.add(stack);
  for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.7 - i * .14, 1.8 - i * .14, 4.2, 20, 1, true), i % 2 ? M.paint(0xa8372c, .8) : M.paint(0xcfc8bb, .85)); seg.position.y = 2.1 + i * 4.2; seg.castShadow = true; seg.material.side = THREE.DoubleSide; stack.add(seg); }
  world.addCircle(SX, SZ, 1.9);
  fences(scene, signs);
  const gates = RINGS.map(r => gate(scene, r));
  // changing closets in front of each gate, beside the road, open side facing the road
  const CL = { C: [-7.5, 6, Math.PI / 2], B: [7.5, 6, -Math.PI / 2], A: [7.5, 6, -Math.PI / 2] };
  const closets = RINGS.map(r => { const [ox, oz, ry] = CL[r.id]; const c = changingCloset(scene, r, r.gate[0] + ox, r.gate[1] + oz, ry); pictoSign(scene, r.gate[0] + ox * .62, r.gate[1] + oz + 2.2, 'hanger', { bg: r.color, h: 2.3, size: 1 }); return c; });
  // radiation signs: scattered, thicker inside the areas
  const nearGate = (x, z, m) => RINGS.some(r => Math.hypot(x - r.gate[0], z - r.gate[1]) < m);
  const onFence = (x, z, m) => RINGS.some(r => Math.abs(Math.hypot(x - r.cx, z - r.cz) - r.r) < m);
  for (let i = 0; i < 170; i++) {
    const a = R() * 6.283, d = 8 + Math.pow(R(), .8) * 110, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (roadDist(x, z) < 4.5 || Math.hypot(x - CAMP.x, z - CAMP.z) < 16 || onFence(x, z, 2.5) || nearGate(x, z, 12)) continue;
    const dp = depthAt(x, z); if (R() > .2 + dp * 1.2) continue;
    signs.add(x, z, { ry: R() * 6.28, kind: R() < .4 ? 'tri' : 'sq', lean: .25 + dp * .3, R, h: 1.1 + R() * .5 });
  }
  for (const r of RINGS) for (const sx of [-1, 1]) signs.add(r.gate[0] + sx * 5.5, r.gate[1] + 3.5, { ry: 0, kind: 'sq', R, lean: .08, h: 1.6, s: .7 });
  signs.finish(scene); if (ctx) ctx.rads = signs.spots;
  // props
  const P = [
    ['barrel_03', 14], ['rusted_wheel_rim_01', 8], ['metal_jerrycan', 8], ['wooden_crate_02', 6], ['propane_tank', 5], ['dead_tree_trunk', 10], ['dead_quiver_trunk', 8], ['concrete_road_barrier', 10],
  ];
  for (const [name, n] of P) for (let i = 0; i < n; i++) {
    const a = R() * 6.283, d = 12 + R() * 105, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (roadDist(x, z) < 4 || onFence(x, z, 2.2) || nearGate(x, z, 13) || Math.hypot(x - CAMP.x, z - CAMP.z) < 15) continue;
    const big = /tree|barrier/.test(name);
    prop(scene, name, x, z, { ry: R() * 6.28, tilt: name === 'barrel_03' && R() < .4 ? 1.5 : (R() - .5) * .15, s: name.startsWith('dead') ? 1.4 + R() * .8 : 1, collide: big ? .6 : name === 'barrel_03' ? .35 : 0 });
  }
  for (const [x, z, ry] of [[4.2, 44, -1.57], [-4.2, 57, 1.57], [4.2, 64, -1.57], [-16, 72.5, 0], [16, 72.5, 0], [-48, 65.5, 0], [48, 65, 0], [-4.2, 12, 1.57], [-68.2, 38, 1.57], [68.2, 38, -1.57]]) prop(scene, 'street_lamp_01', x, z, { ry, tilt: (R() - .5) * .2 + (inRing({ cx: 0, cz: 0, r: 30 }, x, z) || Math.abs(x) > 50 && z < 45 ? .14 : 0), collide: .2 });

  // ---------- base camp ----------
  const camp = new THREE.Mesh(new THREE.CircleGeometry(15, 40), M.mud()); camp.rotation.x = -Math.PI / 2; camp.position.set(CAMP.x, heightAt(CAMP.x, CAMP.z) + .02, CAMP.z); camp.receiveShadow = true; scene.add(camp);
  tent(scene, 8.5, 95, -.25, { w: 4.4, d: 5, color: 0x5e6346 });            // suit tent
  tent(scene, -12, 93, .35, { w: 4.6, d: 5.4, color: 0xe7e3d8, cross: true }); // medic tent
  tent(scene, -20, 96, -.2, { w: 3.8, d: 4.4, color: 0xe8d5c4 }); // vet tent (puppy rescue, safe camp)
  tent(scene, 6, 104, .1, { w: 5, d: 6, color: 0x4f5638 });                 // command tent
  pictoSign(scene, 6.2, 92, 'hanger', { bg: '#f4d21b' });
  pictoSign(scene, -9, 90.3, 'cross', { bg: '#f2f0ea', ring: '#c9221b' });
  pictoSign(scene, -18.2, 93.6, 'paw', { bg: '#ff9ad2', ring: '#161616' });
  sandbags(scene, -6, 80, .1, 7); sandbags(scene, 8, 81, -.15, 6);
  prop(scene, 'utility_box_01', -3, 103, { ry: .3, collide: .6 }); prop(scene, 'metal_jerrycan', -2, 102); prop(scene, 'propane_tank', 13, 99, { collide: .4 });
  prop(scene, 'old_military_crate', 11.5, 92.5, { ry: .4, collide: .6 }); prop(scene, 'wooden_crate_02', -15, 97, { collide: .5 }); prop(scene, 'barrel_03', 14, 88, { collide: .35 });
  prop(scene, 'street_lamp_01', 3, 82, { ry: Math.PI / 2, collide: .2 });
  // suit crate (second wardrobe) at the edge of camp
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.0), M.canvas(0xe9bf1b, 1)); crate.position.set(-8, heightAt(-8, 78) + .5, 78); crate.rotation.y = .3; crate.castShadow = true; scene.add(crate);
  world.addBox(-8, 78, .85, .55, .3); pictoSign(scene, -8.9, 78.8, 'hanger', { h: 2.0, size: .9 });

  return {
    gates,
    spawn: { x: 1.5, z: 87, yaw: 0 },
    wardrobes: [{ x: 8.5, z: 92.5, r: 4.5 }, { x: -8, z: 78, r: 3.5 }, ...closets.map(c => ({ x: c.inside.x, z: c.inside.z, r: 2.6, closet: c }))],
    closets, buildings,
    medic: { x: -12, z: 90.5, r: 4 },
    vet: { x: -20, z: 94.5, r: 3.6 },
    places: [ // map pictures
      { id: 'camp', icon: 'tent', x: 1.5, z: 86, mx: 0, mz: 110, bg: '#f4d21b' },
      { id: 'suits', icon: 'hanger', x: 6, z: 90, mx: 21, mz: 98, bg: '#f4d21b' },
      { id: 'medic', icon: 'cross', x: -9.5, z: 89, mx: -19, mz: 106, bg: '#f2f0ea', ring: '#c9221b' },
      { id: 'vet', icon: 'paw', x: -18, z: 94, mx: -32, mz: 100, bg: '#ff9ad2', ring: '#161616' },
      { id: 'crate', icon: 'hanger', x: -6, z: 80.5, mx: -15, mz: 80, bg: '#f4d21b' },
      { id: 'deep', icon: 'moon', x: TRAIL.x - 3, z: TRAIL.z - 3, bg: '#2c3a5a', ring: '#161616' },
      ...closets.map(c => ({ id: 'closet' + c.ring.id, icon: 'hanger', x: c.front.x, z: c.front.z, bg: c.ring.color, closet: c })),
    ],
  };
}
const roadX2 = z => Math.sin(z * .045) * 3.2;
