// THE D-REX LAB (v0.15). A new clean-room lab building in the open land east of camp (door faces south, toward the
// camp side). Easy walk-in door like the v0.14 bunker door (wide walk-in zone, a door button, a tap on the door).
// Inside (built far away at x ~ 6000): glossy white clean-room walls with a mirror-bright floor, brutalist concrete
// ceiling beams, lab benches, and a huge circular containment door in the far wall. In the middle: a steel pedestal
// with a big red button under a glass dome, and a yellow "DO NOT PUSH" sign with an up arrow (its text is a texture).
// Walking up to the pedestal plays the voiced "Do not push!". Pushing the button (a big screen tap target):
//   lights turn red, two beacons sweep, the klaxon sounds, a voiced "Alert! Containment failure!", the round doors
//   grind open with a shake and a hiss, steam rolls out, and the D-Rex walks out of the steam and chases the explorer
//   out of the lab and across the world until he hides (same glowing hide spots + picture cue as the zombie chase).
//   Being caught is soft (fade, wake at the medic). Afterwards the lab resets so the button can be pushed again.
import * as THREE from 'three';
import { beacon } from './marker.js';
import { heightAt, world, CAMP } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { bindPress } from '../ui.js';
import { glowSprite } from '../pickups.js';
import { loadDrex, Drex } from '../drex.js';
import { cutscene } from './drexcut.js';

export const EXT = { x: 52, z: 80, ry: 0 };   // moved in from (72,95): there the door approach lay outside the walkable world radius (122)         // exterior building centre; door on the +z (south) face
export const DLAB_AT = { x: 6000, z: 0 };            // interior, far away like the other interiors
const W = 22, D = 28, H = 8.6;
const dw0 = 3.6;                                  // entrance doorway width
const X0 = DLAB_AT.x, Z0 = DLAB_AT.z;
const DOOR_R = 3.9;                                  // containment door radius
const PED = { x: 0, z: 0.6 };                         // pedestal
const EW = 14, ED = 11, EH = 7.2;                     // exterior building size
const DREX_SCALE = .97;                              // v0.16.1: 7.96 m model -> ~7.7 m tall (round containment door opening top ~7.95 m, ceiling 8.6 m)
const DREX_LAYER = 3;                                  // lights on this layer only touch the D-Rex                               // 7.8 m model -> ~6.2 m tall (fills the 7.8 m round door)
const CHASE_SPD = 2.25, CHASE_SPD_OUT = 2.35;
const DAWDLE_SPD = 4.6, DAWDLE_SPD_OUT = 4.8;   // v0.17.1: when the explorer stands still / dawdles, the D-Rex speeds up so it catches him in ~5 s         // slow, limping; the explorer runs at 3.2

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); draw(c, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// yellow hazard sign: black/yellow striped border, "DO NOT PUSH", arrow pointing up at the button
const signTex = () => canvasTex(512, 384, (c, w, h) => {
  c.fillStyle = '#f6c81a'; c.fillRect(0, 0, w, h);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = '#141414'; for (let x = -h; x < w + h; x += 56) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 28, 0); c.lineTo(x + 28 + h, h); c.lineTo(x + h, h); c.closePath(); c.fill(); }
  c.restore();
  c.fillStyle = '#f6c81a'; c.fillRect(26, 26, w - 52, h - 52);
  c.strokeStyle = '#141414'; c.lineWidth = 6; c.strokeRect(26, 26, w - 52, h - 52);
  // v0.17: shrink the text until it fits inside the inner yellow panel (it was clipped to "O NOT PUS")
  let fs = 92; c.textAlign = 'center'; c.textBaseline = 'middle';
  do { c.font = `900 ${fs}px Arial, sans-serif`; fs -= 2; } while (c.measureText('DO NOT PUSH').width > w - 52 - 44 && fs > 20);
  c.fillStyle = '#141414'; c.fillText('DO NOT PUSH', w / 2, 112);
  // v0.17: arrow angled up-right, toward the big red button on the pedestal behind/right of the sign
  c.save(); c.translate(w / 2 - 30, 262); c.rotate(Math.PI / 4.6);
  c.beginPath(); c.moveTo(0, -86); c.lineTo(74, -4); c.lineTo(30, -4); c.lineTo(30, 86); c.lineTo(-30, 86); c.lineTo(-30, -4); c.lineTo(-74, -4); c.closePath(); c.fill();
  c.restore();
});
// v0.17 SAFE HOUSE: a dedicated little shelter in the open land south-east of the D-Rex lab, with a big green
// door, a "SAFE HOUSE" sign and a tall pulsing green sky beam + ground rings that only show during the D-Rex chase.
export const SAFE = { x: 64, z: 104, ry: Math.PI + .5 };   // door faces north-west, toward the lab exit
function safeSignTex() {
  return canvasTex(512, 192, (c, w, h) => {
    c.fillStyle = '#1f9a3a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#eaffea'; c.lineWidth = 12; c.strokeRect(12, 12, w - 24, h - 24);
    let fs = 96; do { c.font = `900 ${fs}px Arial, sans-serif`; fs -= 2; } while (c.measureText('SAFE HOUSE').width > w - 70 && fs > 20);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SAFE HOUSE', w / 2, h / 2 + 4);
  });
}
function buildSafeHouse(ctx) {
  const g = new THREE.Group(); g.position.set(SAFE.x, heightAt(SAFE.x, SAFE.z), SAFE.z); g.rotation.y = SAFE.ry; ctx.scene.add(g);
  const wall = M.rust ? M.rust(0x7d8a6a) : new THREE.MeshStandardMaterial({ color: 0x7d8a6a });
  const roofM = new THREE.MeshStandardMaterial({ color: 0x3c4a38, roughness: .8 });
  const BW = 4.6, BD = 3.8, BH = 3.3, DW = 2.2, DH = 2.8;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new THREE.BoxGeometry(BW, BH, .2), wall, 0, BH / 2, -BD / 2);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(.2, BH, BD), wall, sx * BW / 2, BH / 2, 0);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry((BW - DW) / 2, BH, .2), wall, sx * (BW + DW) / 4, BH / 2, BD / 2);
  add(new THREE.BoxGeometry(DW + .1, BH - DH, .2), wall, 0, DH + (BH - DH) / 2, BD / 2);
  const roof = add(new THREE.BoxGeometry(BW + .8, .22, BD + .8), roofM, 0, BH + .1, 0);
  // big green door (two leaves that "slam" shut on a win) + green frame
  const doorM = new THREE.MeshStandardMaterial({ color: 0x27c24a, roughness: .45, emissive: 0x0d5a1e, emissiveIntensity: .6 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x176b2c, roughness: .6 });
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(.18, DH + .2, .3), frame, sx * (DW / 2 + .08), (DH + .2) / 2, BD / 2 + .06);
  add(new THREE.BoxGeometry(DW + .34, .18, .3), frame, 0, DH + .1, BD / 2 + .06);
  const leaves = [-1, 1].map(sx => { const l = add(new THREE.BoxGeometry(DW / 2 - .02, DH - .04, .1), doorM, sx * DW / 4, DH / 2, BD / 2 + .02); return { m: l, sx }; });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshStandardMaterial({ map: safeSignTex(), roughness: .5, emissive: 0x1f9a3a, emissiveIntensity: .35 }));
  sign.position.set(0, BH + .75, BD / 2 + .42); g.add(sign);   // above the door, in front of the roof edge
  // the safe zone: just in front of the door
  world.addBox(SAFE.x, SAFE.z, BW / 2 + .1, BD / 2 + .1, SAFE.ry);
  // highlight: tall green sky beam, pulsing rings, glow
  const fx = new THREE.Group(); fx.visible = false; fx.position.copy(g.position); ctx.scene.add(fx);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 70, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x3dff6a, transparent: true, opacity: .28, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
  beam.position.y = 35; fx.add(beam);
  const rings = [0, 1].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(3.0 + i * .9, 3.35 + i * .9, 40), new THREE.MeshBasicMaterial({ color: 0x4dff78, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); r.rotation.x = -Math.PI / 2; r.position.y = .08 + i * .01; fx.add(r); return r; });
  const glow = glowSprite('#3dff6a', 7, .8); glow.position.y = 2.2; glow.position.z = 0; fx.add(glow);
  const doorGlow = glowSprite('#6dffa0', 3.2, .7); doorGlow.position.set(0, DH / 2, BD / 2 + .4); g.add(doorGlow); doorGlow.visible = false;
  return { g, fx, beam, rings, glow, doorGlow, leaves, spot: { x: SAFE.x + Math.sin(SAFE.ry) * (BD / 2 + 1.6), z: SAFE.z + Math.cos(SAFE.ry) * (BD / 2 + 1.6), r: 3.0, kind: 'safe', icon: 'house', safe: true } };
}

const hazardTex = () => canvasTex(256, 64, (c, w, h) => {
  c.fillStyle = '#f2c318'; c.fillRect(0, 0, w, h); c.fillStyle = '#161616';
  for (let x = -h; x < w + h; x += 48) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 24, h); c.lineTo(x + 24 + h, 0); c.lineTo(x + h, 0); c.closePath(); c.fill(); }
});
const tileTex = () => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#f4f5f6'; c.fillRect(0, 0, w, h);
  let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const g = 225 + R() * 25; c.fillStyle = `rgba(${g},${g},${g + 2},.35)`; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
  c.strokeStyle = 'rgba(150,156,162,.55)'; c.lineWidth = 3;
  for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * 128, 0); c.lineTo(k * 128, h); c.stroke(); c.beginPath(); c.moveTo(0, k * 128); c.lineTo(w, k * 128); c.stroke(); }
});
const floorTex = () => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#e9ecee'; c.fillRect(0, 0, w, h);
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { const g = 200 + R() * 50; c.fillStyle = `rgba(${g},${g},${g},.25)`; c.fillRect(R() * w, R() * h, 1 + R() * 6, 1 + R() * 2); }
  c.strokeStyle = 'rgba(160,166,172,.6)'; c.lineWidth = 3;
  for (let k = 0; k <= 2; k++) { c.beginPath(); c.moveTo(k * 256, 0); c.lineTo(k * 256, h); c.stroke(); c.beginPath(); c.moveTo(0, k * 256); c.lineTo(w, k * 256); c.stroke(); }
});
const steamTex = () => canvasTex(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, 'rgba(245,245,248,.55)'); g.addColorStop(1, 'rgba(235,235,240,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
const beamTex = () => canvasTex(64, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,60,40,.0)'); g.addColorStop(.15, 'rgba(255,50,30,.55)'); g.addColorStop(1, 'rgba(255,40,20,.0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = gx; c.fillRect(0, 0, w, h);
});
const screenTex = (seed) => canvasTex(256, 160, (c, w, h) => {
  c.fillStyle = '#061a2a'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#1f6f9a'; c.lineWidth = 2; for (let y = 0; y < h; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = '#4ad8ff'; c.lineWidth = 3; c.beginPath();
  for (let x = 0; x < w; x += 4) { const y = h * .55 + Math.sin(x * .06 + seed) * 22 * Math.sin(x * .017 + seed * 2) + Math.sin(x * .2) * 4; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.fillStyle = '#7fe8ff'; c.font = 'bold 18px monospace'; c.fillText(['CONTAINMENT OK', 'SUBJECT: D-REX', 'LOCK: ENGAGED'][seed % 3], 10, 24);
});

// ---------------- interior ----------------
function buildInterior(ctx) {
  const group = new THREE.Group(); group.position.set(X0, 0, Z0); group.visible = false; group.userData.keep = true; ctx.scene.add(group);
  const colliders = [], A = {};
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.receiveShadow = true; group.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, ry = 0) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry, 0);
  const rect = (x, z, hw, hd) => colliders.push({ type: 'b', x: X0 + x, z: Z0 + z, hw, hd, c: 1, s: 0 });
  const circle = (x, z, r) => colliders.push({ type: 'c', x: X0 + x, z: Z0 + z, r });

  const tt = tileTex(); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(W / 2.4, H / 2.4);
  const wall = new THREE.MeshPhysicalMaterial({ map: tt, color: 0xa8aeb4, roughness: .32, metalness: 0, clearcoat: .6, clearcoatRoughness: .2 });
  const ft = floorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 3, D / 3);
  const floor = new THREE.MeshPhysicalMaterial({ map: ft, color: 0xa0a5aa, roughness: .14, metalness: .05, clearcoat: 1, clearcoatRoughness: .08 });
  const concrete = M.concrete2(0xa8a49c);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec3, roughness: .32, metalness: .85 });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x5d6368, roughness: .45, metalness: .7 });
  const whiteCab = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f4, roughness: .35, clearcoat: .5 });

  // shell
  add(new THREE.PlaneGeometry(W, D), floor, 0, 0, 0, -Math.PI / 2);
  // far wall with a round hole for the containment door
  { const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, DOOR_R + .15, DOOR_R + .12, 0, Math.PI * 2, true); sh.holes.push(hole);
    add(new THREE.ShapeGeometry(sh, 48), wall, 0, 0, -D / 2); }
  for (const sx of [-1, 1]) add(new THREE.PlaneGeometry(D, H), wall, sx * W / 2, H / 2, 0, 0, -sx * Math.PI / 2);
  // front wall (+z) with the entrance doorway in the middle (3.2 m wide, 3.6 m tall)
  const dw = 3.6, dh = 4.2;
  for (const sx of [-1, 1]) add(new THREE.PlaneGeometry((W - dw) / 2, H), wall, sx * (W + dw) / 4, H / 2, D / 2, 0, Math.PI);
  add(new THREE.PlaneGeometry(dw, H - dh), wall, 0, dh + (H - dh) / 2, D / 2, 0, Math.PI);
  add(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0xd9dcde, roughness: .8 }), 0, H, 0, Math.PI / 2);
  // wall colliders
  rect(0, -D / 2 - .3, W / 2 + .5, .3); rect(-W / 2 - .3, 0, .3, D / 2 + .5); rect(W / 2 + .3, 0, .3, D / 2 + .5);
  for (const sx of [-1, 1]) rect(sx * (W + dw) / 4, D / 2 + .3, (W - dw) / 4, .3);
  // entrance frame + a dark short corridor behind it
  for (const sx of [-1, 1]) box(.25, dh, .5, steel, sx * (dw / 2 + .12), dh / 2, D / 2 - .1);
  box(dw + .5, .25, .5, steel, 0, dh + .12, D / 2 - .1);
  // entrance vestibule (bright white) so the camera never sees the void behind the front wall
  const vest = new THREE.Mesh(new THREE.BoxGeometry(dw + .1, dh, 2.6), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: .6, side: THREE.BackSide })); vest.position.set(0, dh / 2, D / 2 + 1.3); group.add(vest);

  // brutalist concrete ceiling beams (across, and two long ones)
  for (let i = 0; i < 5; i++) { const z = -D / 2 + 3 + i * 5.4; box(W, 1.0, 1.1, concrete, 0, H - .5, z); }
  for (const sx of [-1, 1]) box(.9, .8, D, concrete, sx * 6.2, H - .4, 0);
  // tube lights between beams (white -> red on alarm)
  A.wallM = wall; A.floorM = floor;
  A.tubes = [];
  const tubeM = () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4fbff, emissiveIntensity: 2.4, roughness: .4 });
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
    const z = -D / 2 + 5.7 + i * 5.4, m = tubeM(); const t = box(5.2, .08, .22, m, sx * 3.0, H - .12, z); A.tubes.push(t);
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const t = box(.16, .1, 4.2, tubeM(), sx * (W / 2 - .12), 5.4, -8 + i * 8); A.tubes.push(t); }

  // ---- circular containment door in the far wall ----
  const cz = -D / 2, cy = DOOR_R + .15;
  const ringOut = add(new THREE.TorusGeometry(DOOR_R + .55, .42, 14, 64), concrete, 0, cy, cz + .25);
  const ringIn = add(new THREE.TorusGeometry(DOOR_R + .08, .16, 10, 64), steel, 0, cy, cz + .38);
  // hazard band on the concrete ring
  const hz = hazardTex(); hz.wrapS = THREE.RepeatWrapping; hz.repeat.set(18, 1);
  const band = add(new THREE.TorusGeometry(DOOR_R + .55, .43, 8, 64), new THREE.MeshStandardMaterial({ map: hz, roughness: .6 }), 0, cy, cz + .27); band.scale.set(1, 1, .35);
  // status lights on the ring
  A.status = [];
  for (const sx of [-1, 1]) { const m = new THREE.MeshStandardMaterial({ color: 0x33ff66, emissive: 0x33ff66, emissiveIntensity: 2 }); const l = box(.22, .6, .12, m, sx * (DOOR_R + .55), cy, cz + .7); A.status.push(l); }
  const top = new THREE.MeshStandardMaterial({ color: 0x33ff66, emissive: 0x33ff66, emissiveIntensity: 2 }); A.status.push(box(.6, .22, .12, top, 0, cy + DOOR_R + .55, cz + .7));
  // the dark chamber behind the doors
  const chamber = new THREE.Mesh(new THREE.CylinderGeometry(DOOR_R, DOOR_R, 9, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 1, side: THREE.BackSide }));
  chamber.rotation.x = Math.PI / 2; chamber.position.set(0, cy, cz - 4.5); group.add(chamber);
  const back = new THREE.Mesh(new THREE.CircleGeometry(DOOR_R, 40), new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 1 })); back.position.set(0, cy, cz - 9); group.add(back);
  // two sliding leaves (each a half disc), steel with panel lines and handles
  const leafM = new THREE.MeshStandardMaterial({ color: 0x9aa1a7, roughness: .38, metalness: .8 });
  A.leaves = [];
  for (const sx of [-1, 1]) {
    const shape = new THREE.Shape(); shape.absarc(0, 0, DOOR_R - .02, sx > 0 ? -Math.PI / 2 : Math.PI / 2, sx > 0 ? Math.PI / 2 : Math.PI * 1.5, false); shape.lineTo(0, 0); shape.closePath();
    const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .32, bevelEnabled: false, curveSegments: 40 }), leafM);
    leaf.position.set(0, cy, cz - .45); group.add(leaf); A.leaves.push({ m: leaf, sx });
    // panel lines + handle on the leaf
    for (let k = 1; k <= 3; k++) { const ln = new THREE.Mesh(new THREE.BoxGeometry(.06, (DOOR_R - .3) * 2 * Math.sqrt(1 - (k / 4) ** 2), .04), steelDark); ln.position.set(sx * k * .85, 0, .34); leaf.add(ln); }
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.4, .16), steelDark); hnd.position.set(sx * .55, 0, .4); leaf.add(hnd);
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k + .5) / 6 * Math.PI; const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .06, 8), steelDark); bolt.rotation.x = Math.PI / 2; bolt.position.set(sx * Math.cos(a) * (DOOR_R - .35), Math.sin(a) * (DOOR_R - .35), .35); leaf.add(bolt); }
  }
  rect(0, cz - .3, DOOR_R + 1, .3);

  // ---- pedestal with the big red button under a glass dome ----
  const ped = new THREE.Group(); ped.position.set(PED.x, 0, PED.z); group.add(ped);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, .18, 1.9), steelDark); base.position.y = .09; ped.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.25, 1.6), steel); body.position.y = .18 + .625; ped.add(body);
  const topP = new THREE.Mesh(new THREE.BoxGeometry(1.75, .1, 1.75), steelDark); topP.position.y = 1.48; ped.add(topP);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .03, 8), steelDark); b.position.set(sx * .7, 1.54, sz * .7); ped.add(b); }
  const btnBase = new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, .16, 28), steelDark); btnBase.position.y = 1.6; ped.add(btnBase);
  A.button = new THREE.Mesh(new THREE.SphereGeometry(.44, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe0180f, roughness: .18, clearcoat: 1, emissive: 0x600404, emissiveIntensity: .6 }));
  A.button.scale.y = .62; A.button.position.y = 1.66; ped.add(A.button);
  A.btnGlow = glowSprite('#ff3020', 1.8, .0); A.btnGlow.position.y = 1.9; ped.add(A.btnGlow);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.02, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, roughness: .03, metalness: 0, transparent: true, opacity: .2, depthWrite: false, clearcoat: 1 }));
  dome.position.y = 1.53; ped.add(dome);
  const domeRim = new THREE.Mesh(new THREE.TorusGeometry(1.02, .05, 8, 40), steel); domeRim.rotation.x = Math.PI / 2; domeRim.position.y = 1.53; ped.add(domeRim);
  circle(PED.x, PED.z, 1.25);

  // ---- "DO NOT PUSH" sign in front of the pedestal, arrow pointing up at the button ----
  const sign = new THREE.Group(); sign.position.set(-1.55, 0, PED.z + 2.75); sign.rotation.y = -.18; group.add(sign);
  const st = signTex();
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.28, .06), [steelDark, steelDark, steelDark, steelDark, new THREE.MeshStandardMaterial({ map: st, roughness: .5 }), steelDark]);
  board.position.y = 1.5; sign.add(board);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .95, 10), steelDark); post.position.y = .5; sign.add(post);
  const sbase = new THREE.Mesh(new THREE.BoxGeometry(.7, .05, .5), steelDark); sbase.position.y = .025; sign.add(sbase);
  circle(-1.55, PED.z + 2.75, .45);
  A.sign = sign;

  // ---- side benches with monitors, glassware racks, pipes ----
  const benchTop = new THREE.MeshStandardMaterial({ color: 0x3b4045, roughness: .35, metalness: .3 });
  A.screens = [];
  for (const sx of [-1, 1]) {
    for (const bz of [4.2, -3.6]) {
      const bx = sx * (W / 2 - 1.1);
      box(1.6, .95, 4.2, whiteCab, bx, .475, bz); box(1.75, .08, 4.35, benchTop, bx, .99, bz);
      for (let k = 0; k < 3; k++) box(1.5, .26, 1.25, whiteCab, bx - sx * .02, .22 + k * .3, bz - 1.4 + k * 0); // drawer fronts hint
      rect(bx, bz, .9, 2.2);
      // monitor
      const sm = new THREE.MeshStandardMaterial({ map: screenTex(Math.round(bz + sx * 3 + 5)), emissive: 0xffffff, emissiveMap: screenTex(Math.round(bz + 5)), emissiveIntensity: .8, roughness: .3 });
      const scr = box(1.2, .75, .06, sm, bx + sx * .1, 1.75, bz - .8, -sx * .25); A.screens.push(scr);
      box(.1, .4, .1, steelDark, bx + sx * .1, 1.2, bz - .8);
      // glassware rack
      for (let k = 0; k < 5; k++) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .42 + (k % 2) * .15, 10), new THREE.MeshPhysicalMaterial({ color: [0xbbe8ff, 0xfff1b0, 0xc8ffd0, 0xffc8e0, 0xe0d0ff][k], roughness: .05, transparent: true, opacity: .6 })); gl.position.set(bx - sx * .3, 1.25 + (k % 2) * .07, bz + .4 + k * .3); group.add(gl); }
    }
    // wall pipes
    for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, D - 2, 10), k ? steel : steelDark); p.rotation.x = Math.PI / 2; p.position.set(sx * (W / 2 - .18), 3.2 + k * .3, 0); group.add(p); }
    // wall panels
    for (const pz of [8.5, -8.5]) box(.06, 1.1, .9, steel, sx * (W / 2 - .05), 2.4, pz + (sx > 0 ? 2 : -2));
  }

  // ---- rotating red beacons above the containment door ----
  A.beacons = [];
  const bt = beamTex();
  for (const sx of [-1, 1]) {
    const bg = new THREE.Group(); bg.position.set(sx * (DOOR_R + 1.7), cy + DOOR_R + 1.25, cz + .6); group.add(bg);
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, .25, 14), steelDark); bg.add(housing);
    const lampM = new THREE.MeshStandardMaterial({ color: 0x660000, emissive: 0xff2010, emissiveIntensity: 0, roughness: .3, transparent: true, opacity: .9 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 12), lampM); lamp.position.y = .3; bg.add(lamp);
    const spin = new THREE.Group(); spin.position.y = .3; bg.add(spin);
    for (const d of [0, Math.PI]) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 13), new THREE.MeshBasicMaterial({ map: bt, color: 0xff3020, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      beam.rotation.x = Math.PI / 2; beam.rotation.z = d; beam.position.set(Math.sin(d) * 6.5, -.1, Math.cos(d) * 6.5); beam.rotation.x = Math.PI / 2 + .12;
      spin.add(beam);
    }
    const glow = glowSprite('#ff3020', 2.2, 0); glow.position.y = .3; bg.add(glow);
    // v0.16.1: a real sweeping red spotlight from each beacon (the beam planes above are only the visible glow)
    const spot = new THREE.SpotLight(0xff2414, 0, 48, .42, .55, 1.1);
    spot.position.set(0, 0, 0); spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .05; spot.shadow.camera.near = .5; spot.shadow.camera.far = 48;
    const tgt = new THREE.Object3D(); tgt.position.set(0, -7.5, 11); spin.add(tgt); spot.target = tgt;
    spin.add(spot);
    A.beacons.push({ spin, lampM, glow, sx, spot });
  }

  // ---- steam puffs (pooled sprites) ----
  const stx = steamTex();
  A.steam = [];
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: stx, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    s.visible = false; group.add(s); A.steam.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 1 });
  }

  // ---- lights ----
  A.white = []; A.red = [];
  for (const [x, z] of [[-5, 7], [5, 7], [-5, -4], [5, -4]]) {
    const w = new THREE.PointLight(0xe6f1ff, 0, 12, 2);   // v0.17.2: shorter reach -> pools of cold light under the strips
    w.position.set(X0 + x, 6.6, Z0 + z); w.userData.keep = true; ctx.scene.add(w); A.white.push(w);
    const r = new THREE.PointLight(0xff1a0c, 0, 40, .8); r.position.set(X0 + x, 6.2, Z0 + z); r.userData.keep = true; ctx.scene.add(r); A.red.push(r);
  }
  // v0.16.1: cool neutral fill + soft key on the D-Rex only (light layers): keeps its mustard/brown readable in the red alarm
  A.fill = new THREE.HemisphereLight(0xd6e4ff, 0x4a3a2c, 0); A.fill.layers.set(DREX_LAYER); group.add(A.fill);
  A.key = new THREE.DirectionalLight(0xeaf1ff, 0); A.key.position.set(X0 + 5, 9, Z0 - D / 2 + 9); A.key.target.position.set(X0, 3, Z0 - D / 2 - 2); group.add(A.key.target);
  A.key.layers.set(DREX_LAYER); group.add(A.key);
  A.chamberLight = new THREE.PointLight(0xffe2c0, 0, 16, 1.2); A.chamberLight.position.set(X0, 4.5, Z0 - D / 2 - 2.5); A.chamberLight.userData.keep = true; ctx.scene.add(A.chamberLight);

  const entry = { x: X0, z: Z0 + D / 2 - 2.0, heading: Math.PI };  // just inside the entrance, facing the containment door
  const bounds = { x0: X0 - W / 2, x1: X0 + W / 2, z0: Z0 - D / 2, z1: Z0 + D / 2 + 1.2 };
  return { group, colliders, A, entry, bounds, btnWorld: new THREE.Vector3(X0 + PED.x, 1.9, Z0 + PED.z) };
}

// ---------------- exterior building ----------------
function buildExterior(ctx) {
  const g = new THREE.Group(); const y = heightAt(EXT.x, EXT.z); g.position.set(EXT.x, y, EXT.z); g.rotation.y = EXT.ry; ctx.scene.add(g);
  const concrete = M.concrete2(0xb4b0a8), concDark = M.concrete(0x8e8a82);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec3, roughness: .35, metalness: .8 });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xeef0f1, roughness: .4, clearcoat: .4 });
  const B = (w, h, d, m, x, yy, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  B(EW, EH, ED, white, 0, EH / 2 - .3, 0);
  B(EW + .8, .7, ED + .8, concDark, 0, EH - .3, 0);
  // concrete pilasters on the front
  for (const x of [-6.2, 6.2]) B(.9, EH, .5, concrete, x, EH / 2 - .3, ED / 2 + .2);
  // big round-topped entrance: dark doorway + steel frame
  const dw = 3.4, dh = 3.8;
  const doorM = new THREE.MeshStandardMaterial({ color: 0x8d949a, roughness: .35, metalness: .75 });
  const door = B(dw, dh, .2, doorM, 0, dh / 2 - .3, ED / 2 + .06);
  for (const sx of [-1, 1]) B(.35, dh + .3, .5, steel, sx * (dw / 2 + .17), dh / 2 - .3, ED / 2 + .2);
  B(dw + .7, .35, .5, steel, 0, dh - .1, ED / 2 + .2);
  // hazard strip over the door + a round lab emblem
  const hz = hazardTex(); hz.wrapS = THREE.RepeatWrapping; hz.repeat.set(6, 1);
  B(dw + 1.2, .4, .08, new THREE.MeshStandardMaterial({ map: hz, roughness: .6 }), 0, dh + .5, ED / 2 + .1);
  const emblem = new THREE.Mesh(new THREE.TorusGeometry(1.1, .18, 10, 40), new THREE.MeshStandardMaterial({ color: 0xf2c318, roughness: .5 })); emblem.position.set(-4.6, EH - 1.9, ED / 2 + .08); g.add(emblem);
  const emb2 = new THREE.Mesh(new THREE.CircleGeometry(.92, 32), new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: .6 })); emb2.position.set(-4.6, EH - 1.9, ED / 2 + .05); g.add(emb2);
  // roof vents
  for (const x of [-4, 0, 4]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1.2, 14), steel); v.position.set(x, EH + .6, -2); v.castShadow = true; g.add(v); }
  // colliders: the building, leaving the doorway open in front of the door (walk-in zone sits there)
  const c = Math.cos(EXT.ry), s = Math.sin(EXT.ry);
  // side walls + back of the building are solid; the front doorway (3.4 m) stays open so the D-Rex can come out
  const side = (EW - dw) / 2;
  for (const sx of [-1, 1]) world.addBox(EXT.x + sx * (dw / 2 + side / 2), EXT.z + ED / 2 - .25, side / 2, .3, EXT.ry);
  world.addBox(EXT.x - EW / 2, EXT.z, .3, ED / 2, EXT.ry); world.addBox(EXT.x + EW / 2, EXT.z, .3, ED / 2, EXT.ry);
  world.addBox(EXT.x, EXT.z - ED / 2, EW / 2, .3, EXT.ry);
  // closed steel door: solid for the hero (the walk-in zone is just in front of it); the D-Rex ignores colliders
  world.addBox(EXT.x, EXT.z + ED / 2, dw / 2, .25, EXT.ry);
  return { g, door };
}

const drexlab = {
  id: 'drexlab', icon: 'door', color: '#e8e8ea', pos: { x: EXT.x, z: EXT.z + ED / 2 + 2.2 }, narr: 'drex_lab', radius: 5.5,
  built: false, inside: false, state: 'idle', seq: 0, t: 0, armed: true, armExit: false,
  ...cutscene,

  build(ctx) {
    if (this.built) return this; this.built = true; this.ctx = ctx;
    this.ext = buildExterior(ctx);
    this.marker = beacon(ctx.scene, this.pos.x - 4.2, this.pos.z + 1.6, 'door', '#d8dde2');
    this.room = buildInterior(ctx);
    this.safeHouse = buildSafeHouse(ctx);
    // big invisible-ish tap target over the button (a DOM button placed on the projected 3D button)
    const tb = this.tapBtn = document.createElement('button'); tb.id = 'drexbtn'; tb.setAttribute('aria-label', 'red button');
    document.body.appendChild(tb); bindPress(tb, () => this.push());
    loadDrex().then(gl => {
      this.gltf = gl;
      // ONE D-Rex, re-parented between the lab room (local coords) and the world (world coords)
      this.drexIn = this.drexOut = new Drex(gl, DREX_SCALE);
      this.drexIn.root.traverse(o => { o.layers.enable(DREX_LAYER); if (o.isMesh) o.receiveShadow = true; }); ctx.camera.layers.enable(DREX_LAYER);
      if (ctx.scene.environment) this.drexIn.model.traverse(o => { if (o.isMesh && o.material) { o.material.envMap = ctx.scene.environment; o.material.envMapIntensity = 1.1; } }); this.room.group.add(this.drexIn.root); this.drexIn.root.visible = false;
    }).catch(e => console.warn('drex model', e && e.message));
    return this;
  },
  // ---------- exterior door (local coords: +z out of the door) ----------
  local(p) { const dx = p.x - EXT.x, dz = p.z - EXT.z, co = Math.cos(EXT.ry), si = Math.sin(EXT.ry); const lz0 = dz; return { lx: dx * co - lz0 * si, lz: dx * si + lz0 * co }; },
  toWorld(lx, lz) { const co = Math.cos(EXT.ry), si = Math.sin(EXT.ry); return { x: EXT.x + lx * co + lz * si, z: EXT.z - lx * si + lz * co }; },
  inDoorZone(p) { const l = this.local(p); return Math.abs(l.lx) < 1.7 && l.lz > ED / 2 - .1 && l.lz < ED / 2 + 1.9; },
  exitSpot() { return this.toWorld(0, ED / 2 + 2.6); },
  narrFor() { return 'drex_lab'; },
  action(ctx) { return !this.inside && ctx.realm === 'world' ? { icon: 'door', color: '#7fe36a', onTap: () => this.walkIn() } : null; },
  walkIn() {
    const ctx = this.ctx; if (this.inside || ctx.realm !== 'world') return false;
    const f = this.toWorld(0, ED / 2 + .2); this.armed = true;
    ctx.walkTo(f.x, f.z, () => { if (!this.inside && ctx.realm === 'world') this.goIn(false); }, { r: .6, max: 10 });
    return true;
  },
  tryTap(sx, sy, camera, maxPx = 120) {
    const ctx = this.ctx; if (ctx.realm !== 'world' || this.inside) return false;
    const dw = this.toWorld(0, ED / 2); const p = ctx.hero.pos; if (Math.hypot(p.x - dw.x, p.z - dw.z) > 22) return false;
    const v = new THREE.Vector3(dw.x, heightAt(dw.x, dw.z) + 1.6, dw.z).project(camera); if (v.z > 1) return false;
    const px = (v.x * .5 + .5) * innerWidth, py = (-v.y * .5 + .5) * innerHeight;
    if (Math.hypot(sx - px, sy - py) > maxPx) return false;
    return this.walkIn();
  },
  // ---------- enter / leave ----------
  goIn(fromTest) {
    const ctx = this.ctx; if (this.inside || ctx.realm !== 'world') return;
    ctx.ui.fade(true); ctx.Sfx.creak(); ctx.autoWalk = null;
    const go = () => {
      if (this.inside || ctx.realm !== 'world') return;
      const dg = ctx.danger; if (dg && dg.state !== 'idle') dg.clear(true);
      ctx.setOutdoors(false); ctx.realm = 'drexlab'; ctx.realmOwner = this; this.inside = true; this.armExit = false;
      const it = this.room; it.group.visible = true; ctx.world.colliders.push(...it.colliders);
      this.saveCam = { dist: ctx.controls.dist, pitch: ctx.controls.tPitch }; ctx.controls.dist = 5.4; ctx.controls.tPitch = .1;
      this.saveFog = { col: ctx.scene.fog ? ctx.scene.fog.color.getHex() : 0, den: ctx.scene.fog ? ctx.scene.fog.density : 0 };
      ctx.scene.background = new THREE.Color(0x2a2e33); if (ctx.scene.fog) { ctx.scene.fog.color.set(0x2a2e33); ctx.scene.fog.density = .008; }
      this.saveEnv = ctx.scene.environmentIntensity; ctx.scene.environmentIntensity = .4;
      const Lg = ctx.light; this.saveLight = { sun: Lg.sun.intensity, hemi: Lg.hemi.intensity }; Lg.sun.intensity = .45; Lg.hemi.intensity = .3;
      document.body.classList.add('drexlab-in');
      this.setLights();
      ctx.place(it.entry.x, it.entry.z, it.entry.heading);
      ctx.Sfx.labHum && ctx.Sfx.labHum(true);
      if (this.state === 'idle' || this.state === 'done') ctx.Narrator.play('drex_lab', { prio: 6 });
      ctx.ui.clearAction && ctx.ui.clearAction();
      ctx.ui.setExit(() => this.exit());
      setTimeout(() => ctx.ui.fade(false), 140);
    };
    fromTest ? go() : setTimeout(go, 380);
  },
  leaveRealm(instant) {
    const ctx = this.ctx; if (!this.inside) return;
    this.room.group.visible = false;
    const set = new Set(this.room.colliders); ctx.world.colliders = ctx.world.colliders.filter(x => !set.has(x));
    this.lightsOff();
    if (this.saveCam) { ctx.controls.dist = this.saveCam.dist; ctx.controls.tPitch = this.saveCam.pitch; }
    if (this.saveFog && ctx.scene.fog) { ctx.scene.fog.color.setHex(this.saveFog.col); ctx.scene.fog.density = this.saveFog.den; }
    if (this.saveEnv != null) ctx.scene.environmentIntensity = this.saveEnv;
    if (this.saveLight) { ctx.light.sun.intensity = this.saveLight.sun; ctx.light.hemi.intensity = this.saveLight.hemi; this.saveLight = null; }
    document.body.classList.remove('drexlab-in');
    ctx.setOutdoors(true); ctx.realm = 'world'; ctx.realmOwner = null; this.inside = false; ctx.autoWalk = null;
    ctx.Sfx.labHum && ctx.Sfx.labHum(false);
    this.tapBtn.classList.remove('on');
    ctx.ui.setExit(null);
    if (!instant) { const s = this.exitSpot(); this.armed = false; ctx.place(s.x, s.z, 0); }
  },
  exit(then) {
    const ctx = this.ctx; if (!this.inside || this._exiting) return; this._exiting = true; ctx.ui.fade(true); ctx.Sfx.creak();
    setTimeout(() => { this._exiting = false; this.leaveRealm(false); if (then) then(); setTimeout(() => ctx.ui.fade(false), 120); }, 380);
  },
  setLights() {
    const A = this.room.A, red = this.redK || 0;
    A.white.forEach(l => l.intensity = this.inside ? 24 * (1 - red * .92) : 0);   // v0.17.2: brighter pools, darker between   // v0.17.1: low-key cold strips before the alarm
    A.red.forEach(l => { l.color.setHex(0xd8100a); l.intensity = this.inside ? 11 * red : 0; });   // v0.17.1: deeper red   // v0.16.1: low ambient red; the sweeping beacon spots carry the red
    if (A.beacons) A.beacons.forEach(b => { if (b.spot) b.spot.intensity = this.inside ? 900 * red : 0; });
    if (A.fill) A.fill.intensity = this.inside ? .55 + .35 * red : 0;
    if (A.key) A.key.intensity = this.inside ? .9 + .6 * red : 0;
    // darken the surfaces themselves on alarm so the red reads as deep cinematic red, not pastel pink
            if (this.inside && this.saveLight) { const Lg = this.ctx.light; Lg.sun.intensity = this.saveLight.sun * (.08 - red * .06); Lg.hemi.intensity = this.saveLight.hemi * (.05 - red * .04); }
    if (A.wallM) { const w = (1 - red * .8) * .27; A.wallM.color.setRGB(w * .94, w * .97, w); }   // v0.17.2: darker walls
    if (A.floorM) { const f = (1 - red * .75) * .2; A.floorM.color.setRGB(f * .94, f * .97, f); }   // v0.17.2: darker floor
    if (this.inside) this.ctx.scene.environmentIntensity = .07 - red * .05;   // v0.17.1: darker, moodier
    // cinematic: the room gets darker and redder as the alarm ramps in
    if (this.inside) {
      const bg = this.ctx.scene.background; if (bg && bg.isColor) bg.setRGB(.05 * (1 - red) + .05 * red, .06 * (1 - red) + .005 * red, .08 * (1 - red) + .005 * red);
      if (this.ctx.scene.fog) this.ctx.scene.fog.density = .03 + red * .025;   // v0.17.1: haze
      if (this.ctx.scene.fog) this.ctx.scene.fog.color.copy(bg);
    }
  },
  lightsOff() { const A = this.room.A; A.white.forEach(l => l.intensity = 0); A.red.forEach(l => l.intensity = 0); A.chamberLight.intensity = 0; },

  // ---------- the button ----------
  nearPedestal() { const p = this.ctx.hero.pos; return this.inside && Math.hypot(p.x - X0 - PED.x, p.z - Z0 - PED.z) < 5.2; },
  push() {
    const ctx = this.ctx; if (!this.inside || this.state !== 'idle') return false;
    this.state = 'alarm'; this.seq = 0; this.btnK = 0;
    ctx.Sfx.buttonPush();
    ctx.Sfx.drexAlarm(true);
    setTimeout(() => { if (this.state === 'alarm' || this.state === 'emerge' || this.state === 'chase') ctx.Narrator.play('drex_contain', { prio: 9 }); }, 900);
    this.log = ['push'];
    return true;
  },
  // sequence timeline (seconds since the push)
  timeline(dt) {
    const ctx = this.ctx, A = this.room.A, s0 = this.seq; this.seq += dt; const s = this.seq;
    const ev = (t, name, fn) => { if (s0 < t && s >= t) { this.log.push(name); fn && fn(); } };
    // red lights ramp in over 1.2 s
    this.redK = Math.min(1, s / 1.2);
    ev(1.6, 'doors', () => { ctx.Sfx.doorHiss(3.4); });
    ev(4.6, 'steam', () => { this.steamOn = true; ctx.Sfx.steamPuff(.2, 2.5); });
    ev(6.2, 'spawn', () => { this.spawnDrex(); });
    ev(9.5, 'chase', () => { this.startChase(); });
  },
  spawnDrex() {
    const d = this.drexIn; if (!d) return;
    d.root.visible = true; d.root.position.set(0, 0, -D / 2 - 6.5); d.root.rotation.y = 0; d.roar();
    this.ctx.Sfx.drexGroan('bellow'); this.drexSpeed = 0;
  },
  // v0.17.1: blend from the dawdle speed (explorer standing still) down to the normal chase speed (explorer running)
  chaseSpd(ctx, base, fast) {
    const hs = ctx.hero.speed || 0;
    const k = THREE.MathUtils.clamp((hs - .4) / 2.2, 0, 1);
    const want = fast + (base - fast) * k;
    this.spdNow = this.spdNow == null ? want : this.spdNow + (want - this.spdNow) * .08;
    return this.spdNow;
  },
  startChase() {
    const ctx = this.ctx; if (this.state === 'chase') return;
    this.state = 'chase'; this.chaseT = 0; this.caught = 0; this.groanT = 3;
    const dg = ctx.danger;
    if (dg) {
      if (dg.state !== 'idle') dg.clear(true);
      const p = ctx.hero.pos;
      // inside the lab the glowing goal is the way out: the lab's own door
      // v0.17: ONE safe house for this chase: the nearest reachable one (the dedicated safe house, or a hide spot / camp building)
      const safe = this.pickSafe(p);
      this.safe = safe; this.goal = safe; dg.goal = null;
      dg.lit = [safe]; dg.marks.forEach(m => m.g.visible = false);
      dg.hud.classList.add('on', 'chase'); dg.pic.src = iconURL('house', { bg: '#2fd15a', ring: '#0d3d1a', size: 160 });
    }
    this.showSafe(true);
    ctx.Sfx.chaseMusic && ctx.Sfx.chaseMusic(true);
    ctx.Narrator.play('drex_safe', { prio: 9 }); ctx.ui.flash('house', '#1f9a3a');
  },
  pickSafe(p) {
    const ctx = this.ctx, dg = ctx.danger, ded = this.safeHouse && this.safeHouse.spot;
    if (!ded) return dg.nearest(p);
    // outdoors, if another hide spot is clearly closer to the hero (and not behind the lab), use it
    if (!this.inside && ctx.realm === 'world') {
      const dd = Math.hypot(p.x - ded.x, p.z - ded.z);
      const n = dg.spots.reduce((b, s) => { const d = Math.hypot(p.x - s.x, p.z - s.z); return !b || d < b.d ? { s, d } : b; }, null);
      if (n && n.d + 6 < dd) return n.s;
    }
    return ded;
  },
  showSafe(on) {
    const sh = this.safeHouse; if (!sh) return;
    const ded = this.safe === sh.spot;
    sh.fx.visible = !!on && ded; sh.doorGlow.visible = !!on && ded;
    const ctx = this.ctx;
    if (on && ded && ctx.ui && ctx.ui.mapPin && !this.safePin) {
      this.safePin = ctx.ui.mapPin({ x: SAFE.x, z: SAFE.z, mx: SAFE.x + 17, mz: SAFE.z - 1, id: 'safehouse' }, 'house', '#2fd15a', '#0d3d1a', 'safe', null);
      this.safePin.style.pointerEvents = 'none';
    }
    if (!on && this.safePin) { this.safePin.remove(); this.safePin = null; }
  },
  exitHideSpot() { return { x: X0, z: Z0 + D / 2 + .6, r: 1.6, kind: 'exit', icon: 'door', exit: true }; },
  // keep the follow camera inside the clean room (behind the front wall, below the ceiling)
  clampCamera(ctx) {
    const cam = ctx.camera, h = ctx.hero.pos;
    const lim = { x0: X0 - W / 2 + .5, x1: X0 + W / 2 - .5, z0: Z0 - D / 2 + .6, z1: Z0 + D / 2 - .35, y1: H - .7 };
    const c = cam.position;
    if (c.z > lim.z1 || c.z < lim.z0 || c.x > lim.x1 || c.x < lim.x0 || c.y > lim.y1) {
      // slide the camera along the line hero->camera until it is inside
      const dx = c.x - h.x, dy = c.y - (h.y + 1), dz = c.z - h.z;
      let t = 1;
      const cut = (p0, d, lo, hi) => { if (d > 1e-6) t = Math.min(t, (hi - p0) / d); else if (d < -1e-6) t = Math.min(t, (lo - p0) / d); };
      cut(h.x, dx, lim.x0, lim.x1); cut(h.z, dz, lim.z0, lim.z1);
      if (dy > 1e-6) t = Math.min(t, (lim.y1 - (h.y + 1)) / dy);
      t = Math.max(.12, t);
      c.set(h.x + dx * t, h.y + 1 + dy * t, h.z + dz * t);
    }
  },
  // move the D-Rex out into the world, just inside the lab building's doorway, facing out
  toWorldDrex() {
    const d = this.drexOut; if (!d) return;
    this.ctx.scene.add(d.root);
    const w = this.toWorld(0, ED / 2 - 2.2); d.root.position.set(w.x, heightAt(w.x, w.z), w.z); d.root.rotation.y = 0; d.root.visible = true;
    this.outDelay = 1.0;
  },
  drex() { return this.inside ? this.drexIn : this.drexOut; },
  drexWorldPos() { // world coords of the active D-Rex (same coordinate space as the hero in both realms)
    const d = this.drex(); if (!d) return null; return { x: d.root.position.x + (this.inside ? X0 : 0), z: d.root.position.z + (this.inside ? Z0 : 0) };
  },
  moveDrex(dt, tx, tz, speed, ctx) {
    const d = this.drex(); if (!d) return 0;
    const p = d.root.position, dx = tx - p.x, dz = tz - p.z, dist = Math.hypot(dx, dz);
    const step = Math.min(dist, speed * dt);
    if (dist > 1e-3) { p.x += dx / dist * step; p.z += dz / dist * step; }
    // turn smoothly to face where it walks (model faces +Z in its wrapper)
    const want = Math.atan2(dx, dz); let da = want - d.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da));
    d.root.rotation.y += da * Math.min(1, dt * 2.2);
    if (!this.inside) p.y = heightAt(p.x, p.z);
    // footsteps: one per limb plant (4 per cycle), the limp lands harder
    this.stepAcc = (this.stepAcc || 0) + step / 1.35;
    if (this.stepAcc >= 1 && step > 0) { this.stepAcc -= 1; this.stepN = ((this.stepN || 0) + 1) % 4; const near = Math.hypot(ctx.hero.pos.x - p.x - (this.inside ? X0 : 0), ctx.hero.pos.z - p.z - (this.inside ? Z0 : 0)) < 30; if (near) ctx.Sfx.drexStep(this.stepN === 3); }
    return step / Math.max(dt, 1e-4);
  },
  animateDrex(dt, spd) {
    for (const d of [this.drexIn, this.drexOut]) if (d && d.root.visible) d.update(dt, d === this.drex() ? spd : 0);
  },
  // keep the D-Rex away from the pedestal & side benches inside (simple: push out of circles)
  avoidInside(d) {
    const p = d.root.position;
    for (const [cx, cz, r] of [[PED.x, PED.z, 1.3 + 1.6], [-1.55, PED.z + 2.75, 1.2]]) {
      const dx = p.x - cx, dz = p.z - cz, dd = Math.hypot(dx, dz);
      if (dd < r && dd > 1e-3) {
        p.x = cx + dx / dd * r; p.z = cz + dz / dd * r;
        // head-on against the pedestal: slide sideways around it (always to the +x side) instead of stalling
        if (dz < 0 && Math.abs(dx) < r * .6) p.x += (r * .6 - Math.abs(dx)) * .25 * (cx === PED.x ? 1 : 1);
      }
    }
  },

  // ---------- steam ----------
  emitSteam(n) {
    const A = this.room.A;
    for (let k = 0; k < n; k++) {
      const q = A.steam.find(q => q.life <= 0); if (!q) return;
      const a = Math.random() * Math.PI * 2, r = Math.random() * DOOR_R * .85;
      q.s.position.set(Math.cos(a) * r, .15 + Math.random() * (DOOR_R * 1.1), -D / 2 + .4);
      q.life = q.max = 3.2 + Math.random() * 2.4; q.vx = (Math.random() - .5) * .9; q.vy = .05 + Math.random() * .25; q.vz = 1.3 + Math.random() * 1.6;
      q.size = 1.5 + Math.random() * 1.3; q.s.visible = true; q.s.material.rotation = Math.random() * 6.28;
    }
  },
  updateSteam(dt) {
    const A = this.room.A;
    if (this.steamOn && this.inside && this.seq < 12) { this.steamAcc = (this.steamAcc || 0) + dt * (this.seq < 8 ? 26 : 10); while (this.steamAcc >= 1) { this.steamAcc -= 1; this.emitSteam(1); } }
    for (const q of A.steam) {
      if (q.life <= 0) { if (q.s.visible) q.s.visible = false; continue; }
      q.life -= dt; const k = 1 - q.life / q.max;
      q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt; q.vz *= 1 - dt * .5;
      q.s.scale.setScalar(q.size * (1 + k * 1.3));
      q.s.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (this.redK > .3 ? .62 : .5);
    }
  },

  // ---------- the chase ----------
  hideSpotsLit(dg) { return dg && dg.lit; },
  checkHide(ctx) {
    const dg = ctx.danger, p = ctx.hero.pos;
    if (!dg) return false;
    if (ctx.realm === 'world') {
      if (dg.hidden(p)) return true;
      // camp is safe too; the open land is NOT (the D-Rex keeps chasing through the world until he hides)
      if (Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 16) return true;
      if (this.outGrace > 0) return false;
    }
    return false;
  },
  endChase(kind) { // kind: 'hide' | 'caught' | 'reset'
    const ctx = this.ctx, dg = ctx.danger;
    this.state = kind === 'hide' ? 'leaving' : 'resetting'; this.endT = 0; this.endKind = kind;
    ctx.Sfx.drexAlarm(false); ctx.Sfx.chaseMusic && ctx.Sfx.chaseMusic(false);
    if (dg) { dg.marks.forEach(m => m.g.visible = false); dg.lit = []; dg.hud.className = ''; if (ctx.guide) ctx.guide.clear('danger'); }
    this.showSafe(false);
    this.tapBtn.classList.remove('on');
  },
  pulseSafe() {
    const sh = this.safeHouse; if (!sh || !sh.fx.visible) return;
    const t = this.t, k = .5 + .5 * Math.sin(t * 5);
    sh.beam.material.opacity = .2 + .2 * k;
    sh.rings.forEach((r, i) => { const q = ((t * .8 + i * .5) % 1); r.scale.setScalar(1 + q * 1.2); r.material.opacity = .85 * (1 - q); });
    sh.glow.material.opacity = .55 + .4 * k; sh.doorGlow.material.opacity = .45 + .45 * k;
  },
  hidden() {
    const ctx = this.ctx;
    const sh = this.safeHouse, atSafe = !!(sh && this.safe === sh.spot);
    ctx.Narrator.play(atSafe ? 'drex_safe_win' : 'drex_hide', { prio: 9 }); ctx.Sfx.chime();
    if (atSafe) { this.doorSlam = 1; ctx.Sfx.thud(); }
    ctx.points && ctx.points.add('hide_drex_' + Date.now(), atSafe ? 10 : 5, null, { icon: atSafe ? 'house' : 'hide', color: atSafe ? '#2fd15a' : '#ffd21a' });
    this.endChase('hide');
  },
  caughtSoft() {
    if (this.drex() && this.drex().root.visible) return this.startCutscene();
    const ctx = this.ctx;
    this.endChase('caught');
    ctx.Sfx.thud(); ctx.ui.fade(true); ctx.Narrator.play('drex_caught', { prio: 10 });
    setTimeout(() => {
      if (this.inside) this.leaveRealm(true);
      const m = ctx.area.medic; ctx.place(m.x, m.z + 2.2, Math.PI);
      this.resetLab();
      setTimeout(() => ctx.ui.fade(false), 280);
    }, 900);
  },
  resetLab() {
    const ctx = this.ctx, A = this.room.A;
    this.state = 'idle'; this.seq = 0; this.redK = 0; this.steamOn = false; this.doorK = 0; this.roarDone = false;
    for (const q of A.steam) { q.life = 0; q.s.visible = false; }
    if (this.drexIn) { this.room.group.add(this.drexIn.root); this.drexIn.root.visible = false; }
    ctx.Sfx.drexAlarm(false);
    if (dg_clear(ctx)) { }
    this.outDelay = 0;
    this.setLights();
  },

  update(dt, ctx) {
    if (!this.built) return; this.t += dt;
    const A = this.room.A, p = ctx.hero.pos;
    // ----- exterior walk-in zone (like the v0.14 bunker door) -----
    if (!this.inside && ctx.realm === 'world' && ctx.started) {
      const inZone = this.inDoorZone(p);
      if (inZone && this.armed && !this._exiting) { this.armed = false; this.goIn(false); }
      else if (!inZone) this.armed = true;
    }
    // a chase that is running keeps the danger system from starting its own zombie chase / storm on top
    const dg = ctx.danger;
    if (dg && (this.state === 'alarm' || this.state === 'emerge' || this.state === 'chase')) {
      if (dg.state !== 'idle') dg.clear(true);
      dg.cool = Math.max(dg.cool, 5); dg.wait = Math.max(dg.wait, 30);
    }

    if (this.inside) {
      const e = this.room.entry, b = this.room.bounds;
      if (!isFinite(p.x) || !isFinite(p.z)) ctx.place(e.x, e.z, Math.PI);
      else {
        p.x = Math.min(b.x1 - .45, Math.max(b.x0 + .45, p.x)); p.z = Math.min(b.z1 - .45, Math.max(b.z0 + .45, p.z));
        // the doorway gap in the front wall
        if (p.z > Z0 + D / 2 - .45 && Math.abs(p.x - X0) > dw0 / 2 - .3) p.z = Z0 + D / 2 - .45;   // doorway is 3.6 m wide
      }
      // walk back out through the entrance (armed once you've stepped away from it)
      const de = Math.hypot(p.x - e.x, p.z - e.z);
      if (de > 1.6) this.armExit = true;
      if (this.armExit && p.z > Z0 + D / 2 + .55 && Math.abs(p.x - X0) < dw0 / 2) {
        this.armExit = false;
        const chasing = this.state === 'chase' || this.state === 'emerge';
        this.exit(() => { if (chasing) this.toWorldDrex(); });
        return;
      }
      // "Do not push!" when he walks up to the pedestal
      const near = this.nearPedestal();
      if (near && !this.saidNo && this.state === 'idle') { this.saidNo = true; ctx.Narrator.play('drex_nopush', { prio: 7 }); }
      if (!near && Math.hypot(p.x - X0 - PED.x, p.z - Z0 - PED.z) > 7.5) this.saidNo = false;
      this.placeTapBtn(near || Math.hypot(p.x - X0 - PED.x, p.z - Z0 - PED.z) < 9);
    } else this.tapBtn.classList.remove('on');

    // ----- sequence -----
    if (this.state === 'alarm' || this.state === 'emerge' || this.state === 'chase') {
      this.timeline(dt);
      if (this.state === 'alarm' && this.seq >= 6.2 && this.drexIn && this.drexIn.root.visible) this.state = 'emerge';
    }
    const red = this.redK || 0;
    // doors slide apart from 1.6 s, open by 5 s; the room shakes while they grind
    if (this.state !== 'idle') {
      const k = THREE.MathUtils.clamp((this.seq - 1.6) / 3.4, 0, 1); this.doorK = 1 - Math.pow(1 - k, 2);
    }
    const open = this.doorK || 0;
    A.leaves.forEach(l => l.m.position.x = l.sx * open * (DOOR_R * 1.02));
    const shaking = this.state !== 'idle' && this.seq > 1.6 && this.seq < 5.2;
    this.room.group.position.x = X0 + (shaking ? (Math.random() - .5) * .07 : 0);
    this.room.group.position.y = shaking ? (Math.random() - .5) * .04 : 0;
    // lights + tubes + beacons
    A.tubes.forEach((m, i) => { if (red < .01) m.material.emissive.setRGB(.78, .9, 1); else m.material.emissive.setRGB(1, 1 - red * .95, 1 - red * .97); m.material.emissiveIntensity = (i % 3 === 2 ? .12 : 1.9) * (1 - red) + red * 3.0 * (Math.sin(this.t * 9) > -.3 ? 1 : .25); });   // v0.17.2: before the alarm every third strip is off -> pools and shadow
    A.status.forEach(m => { m.material.emissive.setHex(red > .5 ? 0xff2010 : 0x33ff66); m.material.color.setHex(red > .5 ? 0xff2010 : 0x33ff66); });
    A.beacons.forEach((b, i) => { if (b.spot) b.spot.visible = red > .02; b.spin.rotation.y += dt * (2.4 + i * .3) * (red > .05 ? 1 : 0); b.lampM.emissiveIntensity = red * 3.2; b.glow.material.opacity = red * .8; b.spin.children.forEach(c => { if (c.material) c.material.opacity = red * .55; }); });
    A.button.material.emissiveIntensity = .6 + (this.state === 'idle' ? .35 + .35 * Math.sin(this.t * 3) : 1.2);
    A.btnGlow.material.opacity = this.state === 'idle' ? .25 + .2 * Math.sin(this.t * 3) : .7;
    // button sinks when pushed
    const want = this.state === 'idle' ? 0 : 1; this.btnK = (this.btnK || 0) + (want - (this.btnK || 0)) * Math.min(1, dt * 8);
    A.button.position.y = 1.66 - this.btnK * .09;
    if (this.inside) this.setLights();
    A.chamberLight.intensity = this.inside ? 3 * open : 0;
    if (this.doorSlam > 0) { this.doorSlam = Math.max(0, this.doorSlam - dt * .6); }
    // hero left the lab while the D-Rex was still coming (exit button) -> the D-Rex follows him out
    if (!this.inside && ctx.realm === 'world' && (this.state === 'chase' || this.state === 'emerge') && this.drexOut && this.drexOut.root.parent === this.room.group) this.toWorldDrex();
    this.updateSteam(dt);

    // ----- D-Rex emerge + chase -----
    let spd = 0;
    if ((this.state === 'emerge' || this.state === 'chase') && this.drexIn && this.inside) {
      const d = this.drexIn.root.position;
      if (this.state === 'emerge') {
        spd = this.moveDrex(dt, 0, -D / 2 + 4.2, 1.15, ctx);
        if (d.z > -D / 2 + 3.6) this.startChase();
      } else {
        const hx = p.x - X0, hz = p.z - Z0;
        spd = this.moveDrex(dt, hx, hz, this.chaseSpd(ctx, CHASE_SPD, DAWDLE_SPD), ctx); this.avoidInside(d ? this.drexIn : null);
      }
    }
    if (this.state === 'chase' && !this.inside && ctx.realm === 'world' && this.drexOut && this.drexOut.root.visible) {
      if (this.outDelay > 0) this.outDelay -= dt;
      else spd = this.moveDrex(dt, p.x, p.z, this.chaseSpd(ctx, CHASE_SPD_OUT, DAWDLE_SPD_OUT), ctx);
    }
    if (this.state === 'chase') {
      this.chaseT += dt; this.groanT -= dt;
      if (this.groanT <= 0) { this.groanT = 5 + Math.random() * 3; ctx.Sfx.drexGroan('groan'); }
      // v0.17: picture cue + green sparkle trail / screen-edge pointer to the ONE safe house (inside: to the way out)
      if (dg && this.safe) {
        if (this.inside) {
          const e = this.exitHideSpot();
          if (ctx.guide) ctx.guide.set('danger', p, e, { color: 0x3dff6a, icon: 'house' });
        } else if (ctx.realm === 'world') {
          if (!dg.lit.includes(this.safe)) dg.lit = [this.safe];
          if (ctx.guide) ctx.guide.set('danger', p, this.safe, { color: 0x3dff6a, icon: 'house' });
        }
        this.pulseSafe();
      }
      // hidden?
      if (this.checkHide(ctx)) { this.hidden(); }
      else {
        const dp = this.drexWorldPos();
        if (dp && (this.drex() && this.drex().root.visible) && !(this.outDelay > 0)) {
          const dd = Math.hypot(p.x - dp.x, p.z - dp.z);
          if (dd < 2.3 && this.chaseT > 2.5) { this.caught = (this.caught || 0) + dt; if (this.caught > .5) this.caughtSoft(); }
          else this.caught = 0;
        }
      }
    }
    // ----- after: the D-Rex goes back to its lab; then everything resets -----
    if (this.state === 'leaving' || this.state === 'resetting') {
      this.endT += dt;
      const d = this.drex();
      if (this.state === 'leaving' && d && d.root.visible) {
        // walk away from the explorer, toward the lab
        const home = this.inside ? { x: 0, z: -D / 2 - 6 } : this.toWorld(0, ED / 2 - 3);
        spd = this.moveDrex(dt, home.x, home.z, 1.6, ctx);
        if (this.endT > 3.5) d.root.visible = false;
      }
      if (this.endT > (this.endKind === 'hide' ? 5.5 : .2)) this.resetLab();
    }
    this.animateDrex(dt, spd);
    if (this.state === 'cutscene') { this.updateCutscene(dt); return; }
    if (this.inside) this.clampCamera(ctx);
  },
  placeTapBtn(show) {
    const ctx = this.ctx, tb = this.tapBtn;
    if (!show || !this.inside || this.state !== 'idle') { tb.classList.remove('on'); return; }
    const v = this.room.btnWorld.clone().project(ctx.camera);
    if (v.z > 1) { tb.classList.remove('on'); return; }
    tb.classList.add('on');
    tb.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; tb.style.top = ((-v.y * .5 + .5) * innerHeight) + 'px';
  },
};
const REACH_TMP = 14;
function dg_clear(ctx) { const dg = ctx.danger; if (dg) { dg.marks.forEach(m => m.g.visible = false); dg.lit = []; dg.hud.className = ''; if (ctx.guide) ctx.guide.clear('danger'); } return true; }
export default drexlab;
