// Point collectibles: little procedural models (gas mask, oxygen tank, Soviet GP-5 mask, deep-grass treasures)
// plus a soft glow sprite so kids can spot them. Geometry is shared between copies.
import * as THREE from 'three';
import { M } from './materials.js';

export const KINDS = {
  gasmask: { pts: 10, icon: 'gasmask', color: '#3d8fd8' },
  oxygen: { pts: 15, icon: 'oxygen', color: '#3fae3a' },
  gp5: { pts: 25, icon: 'gp5', color: '#c8261e' },
};
const geo = {}; const G = (k, f) => geo[k] || (geo[k] = f());
const glowTexCache = {};
export function glowTex(hex) {
  if (glowTexCache[hex]) return glowTexCache[hex];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, hex); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  return (glowTexCache[hex] = new THREE.CanvasTexture(cv));
}
export function glowSprite(hex, size = 1, opacity = .7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(hex), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size); return s;
}
function mesh(g, geoKey, f, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(G(geoKey, f), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; }

export function makePickup(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  if (kind === 'gasmask') { // modern full-face mask, black rubber, clear visor, one olive filter on the side
    const rub = M.rubber(0x1b1b1b, .55);
    mesh(body, 'gm_face', () => { const s = new THREE.SphereGeometry(.13, 18, 14, 0, Math.PI * 2, 0, Math.PI * .62); s.scale(1, 1.2, .75); return s; }, rub, 0, 0, 0, Math.PI / 2);
    mesh(body, 'gm_visor', () => { const s = new THREE.SphereGeometry(.105, 18, 12, -1, 2, .4, 1.1); s.scale(1, 1.1, .8); return s; }, M.visor(), 0, .03, .01, Math.PI / 2);
    mesh(body, 'gm_filter', () => new THREE.CylinderGeometry(.05, .05, .06, 16), M.paint(0x5f6a3c, .6), .1, -.06, .06, 0, 0, Math.PI / 2.5);
    mesh(body, 'gm_valve', () => new THREE.CylinderGeometry(.035, .03, .04, 12), rub, 0, -.12, .07, Math.PI / 2);
    mesh(body, 'gm_strap', () => new THREE.TorusGeometry(.14, .008, 5, 20, Math.PI), rub, 0, 0, -.02, Math.PI / 2, 0, 0);
    body.rotation.x = -Math.PI / 2 + .25; body.position.y = .08;
  } else if (kind === 'oxygen') { // green steel cylinder lying on the floor, brass valve, white gauge
    const steel = M.paint(0x2f7a3a, .45, .35);
    mesh(body, 'o2_body', () => new THREE.CylinderGeometry(.09, .09, .55, 18), steel);
    mesh(body, 'o2_dome', () => new THREE.SphereGeometry(.09, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, .275, 0);
    mesh(body, 'o2_valve', () => new THREE.CylinderGeometry(.025, .03, .08, 10), M.metal(0xb8913a, .3), 0, .39, 0);
    mesh(body, 'o2_gauge', () => new THREE.CylinderGeometry(.03, .03, .015, 14), M.paint(0xf2f2ea, .3), .03, .41, 0, 0, 0, Math.PI / 2);
    mesh(body, 'o2_band', () => new THREE.CylinderGeometry(.092, .092, .06, 18), M.paint(0xe9e7dc, .4), 0, .14, 0);
    body.rotation.z = Math.PI / 2; body.rotation.y = .4; body.position.y = .09;
  } else if (kind === 'gp5') { // Soviet GP-5: grey-green rubber hood, two round glass eyes, ribbed filter can screwed under the chin
    const rub = M.rubber(0x6b735f, .7), met = M.metal(0x8c8f86, .45);
    mesh(body, 'gp_head', () => { const s = new THREE.SphereGeometry(.14, 18, 14); s.scale(1, 1.25, 1); return s; }, rub);
    for (const sx of [-1, 1]) {
      mesh(body, 'gp_rim', () => new THREE.TorusGeometry(.045, .01, 8, 18), met, sx * .055, .04, .125);
      mesh(body, 'gp_eye', () => new THREE.CircleGeometry(.042, 18), M.lens(), sx * .055, .04, .128);
    }
    mesh(body, 'gp_box', () => new THREE.CylinderGeometry(.035, .04, .05, 12), met, 0, -.11, .1, Math.PI / 2.6);
    mesh(body, 'gp_can', () => new THREE.CylinderGeometry(.055, .055, .13, 16), M.paint(0x59604a, .7), 0, -.2, .15, Math.PI / 3);
    for (let i = 0; i < 3; i++) mesh(body, 'gp_rib', () => new THREE.TorusGeometry(.056, .006, 4, 16), M.paint(0x434938, .7), 0, -.17 - i * .03, .13 + i * .017, Math.PI / 3 + Math.PI / 2);
    body.rotation.x = -1.1; body.position.y = .12; body.rotation.z = .3;
  } else return makeTreasure(kind);
  g.userData.kind = kind; return g;
}
// deep dark-grass treasures
export const TREASURES = [
  { id: 'star', pts: 50, color: '#ffd23a' }, { id: 'crystal', pts: 60, color: '#6fd8ff' }, { id: 'goldmask', pts: 75, color: '#ffc23a' },
  { id: 'moonstone', pts: 100, color: '#c9d8ff' }, { id: 'badge', pts: 125, color: '#ffcf4a' }, { id: 'glowjar', pts: 150, color: '#9dff7a' },
  { id: 'lantern', pts: 200, color: '#ffb35a' }, { id: 'chest', pts: 250, color: '#ffd76a' },
];
function makeTreasure(id) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const gold = M.metal(0xd8a93a, .25);
  if (id === 'star') { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .09 : .22; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } mesh(body, 'tr_star', () => new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015 }), M.emissive(0xffcf2a, 1.6)); body.position.y = .45; }
  else if (id === 'crystal') { mesh(body, 'tr_cry', () => new THREE.OctahedronGeometry(.2, 0), M.emissive(0x48c8ff, 1.4)); body.scale.set(.8, 1.6, .8); body.position.y = .4; }
  else if (id === 'goldmask') { const m = makePickup('gp5'); m.traverse(o => { if (o.isMesh && o.material !== M.lens()) o.material = gold; }); body.add(m); body.scale.setScalar(1.6); }
  else if (id === 'moonstone') { mesh(body, 'tr_moon', () => new THREE.DodecahedronGeometry(.18, 1), M.emissive(0xb8c8ff, 1.2)); body.position.y = .3; }
  else if (id === 'badge') { mesh(body, 'tr_badge', () => new THREE.CylinderGeometry(.18, .18, .03, 28), gold, 0, 0, 0, Math.PI / 2); mesh(body, 'tr_bdg2', () => new THREE.CylinderGeometry(.1, .1, .035, 3), M.paint(0x161616, .4), 0, 0, .002, Math.PI / 2); body.position.y = .4; }
  else if (id === 'glowjar') { mesh(body, 'tr_jar', () => new THREE.CylinderGeometry(.11, .11, .26, 16), M.lens()); mesh(body, 'tr_jarin', () => new THREE.SphereGeometry(.07, 12, 8), M.emissive(0x9dff7a, 2.2)); mesh(body, 'tr_lid', () => new THREE.CylinderGeometry(.115, .115, .04, 16), M.metal(0x7a6a4a, .5), 0, .15, 0); body.position.y = .15; }
  else if (id === 'lantern') { mesh(body, 'tr_lf', () => new THREE.BoxGeometry(.2, .3, .2), M.metal(0x3a3228, .5)); mesh(body, 'tr_lg', () => new THREE.BoxGeometry(.16, .22, .21), M.emissive(0xffaa44, 2)); mesh(body, 'tr_lr', () => new THREE.TorusGeometry(.07, .01, 6, 14, Math.PI), M.metal(0x3a3228, .5), 0, .18, 0); body.position.y = .16; }
  else { mesh(body, 'tr_cb', () => new THREE.BoxGeometry(.5, .28, .32), M.paint(0x6b4426, .8)); mesh(body, 'tr_cl', () => new THREE.CylinderGeometry(.16, .16, .5, 14, 1, false, 0, Math.PI), M.paint(0x6b4426, .8), 0, .14, 0, 0, 0, Math.PI / 2); for (const sx of [-.18, .18]) mesh(body, 'tr_cbd', () => new THREE.BoxGeometry(.04, .3, .34), gold, sx, .02, 0); mesh(body, 'tr_cg', () => new THREE.BoxGeometry(.42, .02, .26), M.emissive(0xffd76a, 1.8), 0, .145, 0); body.position.y = .14; }
  g.userData.kind = id; return g;
}


// A visible collectible must always be pickable. After a reload the interior is rebuilt
// with the original ids, but save.pts.got still lists them, so points.add() would refuse
// the pickup and leave a glowing item you cannot take. Mint a fresh generation first.
export const RESPAWN = 150;
export function freshPickupId(item, points) {
  if (!item.baseId) item.baseId = item.id;
  if (!item.gen) item.gen = 1;
  if (points && points.has && points.has(item.id)) {
    do { item.gen += 1; item.id = item.baseId + '_' + item.gen; } while (points.has(item.id));
  }
  return item.id;
}
