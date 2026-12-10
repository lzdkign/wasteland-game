// THE D-REX (v0.15): an original mutant dinosaur built from scratch in Blender (tools/drex/drex.py: metaball body,
// baked mustard/brown-stripe skin, our own 27-bone rig). No film assets. Animated procedurally here:
// a slow, lopsided, gorilla-style knuckle-walk (two big front arms, a limp on the right arm), breathing idle,
// and a rear-up bellow. The model faces +Z inside this wrapper.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';

const URL_ = new URL('../assets/creatures/drex.glb', import.meta.url).href;
let cache = null;
export function loadDrex(url = URL_) { // one shared download
  if (!cache) cache = new Promise((res, rej) => new GLTFLoader().load(url, g => res(g), undefined, rej));
  return cache;
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const tq = new THREE.Quaternion(), tv = new THREE.Vector3();

export class Drex {
  constructor(gltf, scale = .62) {
    this.root = new THREE.Group(); this.root.userData.keep = true;
    const m = gltf.scene; this.model = m; m.rotation.y = Math.PI; m.scale.setScalar(scale); this.root.add(m);
    this.scale = scale;
    this.B = {};
    m.traverse(o => {
      if (o.isBone) this.B[o.name.replace(/[.]/g, '')] = o;
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        const mt = o.material; if (mt && mt.map) { mt.roughness = .85; mt.envMapIntensity = .8; if (mt.normalMap) mt.normalScale.set(1.35, 1.35); }
      }
    });
    m.updateMatrixWorld(true);
    // rest local + rest model-space rotations, so poses can rotate around model-space axes
    const inv = new THREE.Quaternion().copy(m.getWorldQuaternion(new THREE.Quaternion())).invert();
    this.rest = {};
    for (const [k, b] of Object.entries(this.B)) {
      const w = b.getWorldQuaternion(new THREE.Quaternion()); this.rest[k] = { q: b.quaternion.clone(), p: b.position.clone(), wInv: inv.clone().multiply(w).invert() };
    }
    this.t = 0; this.phase = 0; this.mode = 'idle'; this.speed = 0; this.roarT = 0; this.jawOpen = 0; this.lean = 0;
    this.pose(0);
  }
  // rotate bone k by angle a around a MODEL-space axis (x = his left/right, y = up, z = forward in the glb frame)
  rot(k, axis, a) {
    const b = this.B[k], r = this.rest[k]; if (!b || !a) return;
    tv.copy(axis).applyQuaternion(r.wInv).normalize(); tq.setFromAxisAngle(tv, a); b.quaternion.multiply(tq);
  }
  reset() { for (const [k, b] of Object.entries(this.B)) { const r = this.rest[k]; b.quaternion.copy(r.q); b.position.copy(r.p); } }
  // model frame: forward is -Z in the glb, so "swing forward" = +angle about +X
  pose(dt) {
    this.t += dt; const t = this.t;
    const walk = Math.min(1, this.speed / 1.6), PER = 2.5 / (0.7 + .5 * walk); // slow heavy cycle
    this.phase = (this.phase + dt / PER * (walk > .02 ? 1 : 0)) % 1;
    const P = this.phase * Math.PI * 2;
    this.reset();
    const br = Math.sin(t * 1.6);              // breathing
    const roar = this.roarT > 0 ? Math.sin(Math.min(1, this.roarT / 2.6) * Math.PI) : 0; // 0..1..0
    if (this.roarT > 0) this.roarT = Math.max(0, this.roarT - dt);
    // limb phases (lateral sequence); the right front arm is the bad one: late, short and quick
    const ph = { hindL: 0, foreL: .25, hindR: .5, foreR: .80 };
    const leg = (side, p0) => {
      const a = P - p0 * Math.PI * 2, s = Math.sin(a), lift = Math.max(0, Math.cos(a));
      this.rot('thigh' + side, X, -walk * (.2 * s));
      this.rot('shin' + side, X, walk * (.18 * lift));
      this.rot('foot' + side, X, walk * .12 * lift);
    };
    const arm = (side, p0, k) => {
      const a = P - p0 * Math.PI * 2, s = Math.sin(a), lift = Math.max(0, Math.cos(a));
      this.rot('upArm' + side, X, -walk * k * (.2 * s) - roar * .45);
      this.rot('upArm' + side, Z, (side === 'L' ? -1 : 1) * (walk * .04 * lift + roar * .3));
      this.rot('foreArm' + side, X, walk * k * .22 * lift);
      this.rot('hand' + side, X, walk * k * .15 * lift);
    };
    leg('L', ph.hindL); leg('R', ph.hindR); arm('L', ph.foreL, 1); arm('R', ph.foreR, .62);
    // body: heavy bob, roll towards the limping side when the bad arm takes weight, rear up for the roar
    const limp = Math.max(0, Math.sin(P - ph.foreR * Math.PI * 2 - Math.PI / 2)) ** 2;
    const bob = walk * (.05 * Math.sin(P * 2) + .09 * limp);
    if (this.B.hips) this.B.hips.position.y = this.rest.hips.p.y - bob * 1.4 + roar * .6;
    this.rot('hips', X, -roar * .38 + walk * .02 * Math.sin(P * 2));
    this.rot('hips', Z, walk * (.05 * Math.sin(P) + .07 * limp));
    this.rot('spine', X, .015 * br - roar * .12);
    this.rot('chest', X, .02 * br - roar * .14);
    this.rot('chest', Z, -walk * .06 * limp);
    this.rot('neck', X, roar * .35 - walk * .04);
    this.rot('head', X, roar * .25 + .02 * Math.sin(t * .7));
    this.rot('head', Y, .12 * Math.sin(t * .45) * (1 - walk * .6));
    this.rot('neck', Z, walk * .05 * Math.sin(P));
    const jaw = Math.max(this.jawOpen, roar * .9, .05 + .04 * Math.max(0, br));
    this.rot('jaw', X, -jaw * .55);
    // tail swings opposite the hips; the tiny chest arms twitch
    for (let i = 1; i <= 4; i++) { this.rot('tail' + i, Y, (walk * .09 + .03) * Math.sin(P + i * .7 + t * .3)); this.rot('tail' + i, X, .03 * Math.sin(t * .8 + i) + roar * .08); }
    for (const sd of ['L', 'R']) { this.rot('sArm' + sd, X, .25 * Math.sin(t * 2.3 + (sd === 'L' ? 0 : 1.7)) + roar * .5); this.rot('sFore' + sd, X, -.3 - .2 * Math.sin(t * 3.1)); }
  }
  roar() { this.roarT = 2.6; }
  update(dt, speed, mode) { this.speed = speed; if (mode) this.mode = mode; this.pose(dt); }
}
