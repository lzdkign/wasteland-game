// Area: the open wasteland around the old reactor. Add new areas as their own file and list them in areas/index.js.
import * as THREE from 'three';
import { ruin, Signs, fences, gate, road, tent, pictoSign, prop, sandbags, rng } from '../build.js';
import { heightAt, RINGS, CAMP, world, depthAt } from '../world.js';
import { M } from '../materials.js';

// [x, z, w, d, floors, ry, tilt, damage]
const RUINS = [
  [-40, 97, 10, 8, 2, .3, .03, .25], [36, 104, 12, 9, 3, -.2, .05, .3], [-78, 30, 9, 9, 2, .8, .07, .35], [82, 42, 14, 10, 3, .1, .05, .35],
  [62, -72, 12, 10, 4, .5, .07, .45], [-70, -62, 10, 10, 3, -.3, .09, .45], [-92, -10, 12, 9, 3, 1.2, .06, .4], [95, -20, 10, 12, 2, .4, .05, .35],
  [-26, 46, 9, 8, 3, .2, .09, .5], [32, 47, 10, 9, 3, -.4, .12, .55], [-51, 6, 12, 10, 4, .6, .1, .55], [51, 12, 11, 9, 3, .9, .13, .6],
  [-12, -52, 10, 8, 3, .1, .12, .6], [47, -14, 10, 8, 3, -.7, .11, .6], [-30, -44, 9, 8, 2, .4, .1, .55],
  [-21, 26, 9, 8, 3, .3, .16, .75], [24, 19, 10, 8, 4, -.6, .18, .8], [-29, -11, 11, 9, 3, 1.0, .2, .8], [14, -29, 9, 9, 3, .4, .15, .75],
];

export function build(scene, ctx) {
  const R = rng(4242), signs = new Signs();
  road(scene);
  for (const [x, z, w, d, f, ry, t, dmg] of RUINS) ruin(scene, { x, z, w, d, floors: f, ry, tilt: t, dmg, seed: Math.round(x * 13 + z * 7 + 1000) });
  // the old reactor building, heart of the red zone
  ruin(scene, { x: -2, z: -4, w: 22, d: 15, floors: 5, ry: .15, tilt: .04, dmg: .95, seed: 777 });
  const stack = new THREE.Group(); stack.position.set(10, heightAt(10, -12) - .5, -12); stack.rotation.set(.12, 0, -.09); scene.add(stack);
  for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.7 - i * .14, 1.8 - i * .14, 4.2, 20, 1, true), i % 2 ? M.paint(0xa8372c, .8) : M.paint(0xcfc8bb, .85)); seg.position.y = 2.1 + i * 4.2; seg.castShadow = true; seg.material.side = THREE.DoubleSide; stack.add(seg); }
  world.addCircle(10, -12, 1.9);
  fences(scene, signs);
  const gates = RINGS.map(r => gate(scene, r));
  // radiation signs scattered through the land, thicker the deeper you go
  for (let i = 0; i < 150; i++) {
    const a = R() * 6.283, d = 8 + Math.pow(R(), .8) * 108, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < 5 && z > 6) continue; if (Math.hypot(x - CAMP.x, z - CAMP.z) < 16) continue;
    if (RINGS.some(r => Math.abs(d - r.r) < 2.5)) continue;
    if (R() > .35 + depthAt(x, z) * .9 && d > 40) continue;
    signs.add(x, z, { ry: R() * 6.28, kind: R() < .4 ? 'tri' : 'sq', lean: .25 + depthAt(x, z) * .3, R, h: 1.1 + R() * .5 });
  }
  // signs along the road at each ring
  for (const r of RINGS) for (const sx of [-1, 1]) signs.add(sx * 5.5, r.r + 3.5, { ry: 0, kind: 'sq', R, lean: .08, h: 1.6, s: .7 });
  signs.finish(scene);
  // props
  const P = [
    ['barrel_03', 14], ['rusted_wheel_rim_01', 8], ['metal_jerrycan', 8], ['wooden_crate_02', 6], ['propane_tank', 5], ['dead_tree_trunk', 10], ['dead_quiver_trunk', 8], ['concrete_road_barrier', 10],
  ];
  for (const [name, n] of P) for (let i = 0; i < n; i++) {
    const a = R() * 6.283, d = 12 + R() * 105, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < 4 && z > 6) continue; if (RINGS.some(r => Math.abs(d - r.r) < 2)) continue; if (Math.hypot(x - CAMP.x, z - CAMP.z) < 15) continue;
    const big = /tree|barrier/.test(name);
    prop(scene, name, x, z, { ry: R() * 6.28, tilt: name === 'barrel_03' && R() < .4 ? 1.5 : (R() - .5) * .15, s: name.startsWith('dead') ? 1.4 + R() * .8 : 1, collide: big ? .6 : name === 'barrel_03' ? .35 : 0 });
  }
  for (let i = 0; i < 7; i++) { const z = 10 + i * 13, x = roadX2(z) + (i % 2 ? 4.2 : -4.2); prop(scene, 'street_lamp_01', x, z, { ry: i % 2 ? -Math.PI / 2 : Math.PI / 2, tilt: (R() - .5) * .25 + (i < 3 ? .15 : 0), collide: .2 }); }

  // ---------- base camp ----------
  const camp = new THREE.Mesh(new THREE.CircleGeometry(15, 40), M.mud()); camp.rotation.x = -Math.PI / 2; camp.position.set(CAMP.x, heightAt(CAMP.x, CAMP.z) + .02, CAMP.z); camp.receiveShadow = true; scene.add(camp);
  tent(scene, 8.5, 95, -.25, { w: 4.4, d: 5, color: 0x5e6346 });            // suit tent
  tent(scene, -12, 93, .35, { w: 4.6, d: 5.4, color: 0xe7e3d8, cross: true }); // medic tent
  tent(scene, 6, 104, .1, { w: 5, d: 6, color: 0x4f5638 });                 // command tent
  pictoSign(scene, 6.2, 92, 'hanger', { bg: '#f4d21b' });
  pictoSign(scene, -9, 90.3, 'cross', { bg: '#f2f0ea', ring: '#c9221b' });
  sandbags(scene, -6, 80, .1, 7); sandbags(scene, 8, 81, -.15, 6);
  prop(scene, 'utility_box_01', -3, 103, { ry: .3, collide: .6 }); prop(scene, 'metal_jerrycan', -2, 102); prop(scene, 'propane_tank', 13, 99, { collide: .4 });
  prop(scene, 'old_military_crate', 11.5, 92.5, { ry: .4, collide: .6 }); prop(scene, 'wooden_crate_02', -15, 97, { collide: .5 }); prop(scene, 'barrel_03', 14, 88, { collide: .35 });
  prop(scene, 'street_lamp_01', 3, 82, { ry: Math.PI / 2, collide: .2 });
  // suit crate (second wardrobe) outside the yellow gate
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.0), M.canvas(0xe9bf1b, 1)); crate.position.set(-7, heightAt(-7, 68) + .5, 68); crate.rotation.y = .3; crate.castShadow = true; scene.add(crate);
  world.addBox(-7, 68, .85, .55, .3); pictoSign(scene, -7.9, 68.8, 'hanger', { h: 2.0, size: .9 });

  return {
    gates,
    spawn: { x: 1.5, z: 87, yaw: 0 },
    wardrobes: [{ x: 8.5, z: 92.5, r: 4.5 }, { x: -7, z: 68, r: 3.5 }],
    medic: { x: -12, z: 90.5, r: 4 },
    places: [ // map pictures
      { id: 'camp', icon: 'tent', x: 1.5, z: 86, bg: '#f4d21b' },
      { id: 'suits', icon: 'hanger', x: 6, z: 90, bg: '#f4d21b' },
      { id: 'medic', icon: 'cross', x: -9.5, z: 89, bg: '#f2f0ea', ring: '#c9221b' },
      { id: 'crate', icon: 'hanger', x: -5, z: 70.5, bg: '#f4d21b' },
    ],
  };
}
const roadX2 = z => Math.sin(z * .045) * 3.2;
