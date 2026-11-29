// THE MELTDOWN LAB (v0.14): behind the Bunker Buttons door is the secret lab where the meltdown started and the
// zombies came from. It's safe now, and it's the explorer's own lab. Built far away (x ~ 4000) like the other
// interiors; walk in through the wide door zone outside, tap the door, or press the door button.
// Stations (all big picture buttons, all voiced, all endless):
//   mix      chemical mixing bench: 6 bottles that never run out; tap two -> a reaction that is always the same for
//            that pair (fizz, foam, color change, glow, smoke, crystals, a rainbow, or a kid-safe "boom" with soot)
//   volcano  elephant-toothpaste foam volcano     ooze     glowing-ooze maker (turn the crank)
//   tesla    Tesla coil lightning button          micro    microscope with wiggly zombie germs to cure
//   tank     specimen tank with a sleepy zombie   reactor  the meltdown reactor console: press the lights to cool it
import * as THREE from 'three';
import { M } from '../materials.js';
import { iconURL, picto } from '../icons.js';
import { makePickup, glowSprite } from '../pickups.js';
import { bindPress } from '../ui.js';
import { Figure } from '../figure.js';

export const LAB_AT = { x: 4000, z: 0 };
const W = 16, D = 12, H = 3.4, X0 = LAB_AT.x, Z0 = LAB_AT.z;

export const BOTTLES = [
  { id: 'R', name: 'red', hex: '#e8392c' }, { id: 'B', name: 'blue', hex: '#2f7fe8' }, { id: 'Y', name: 'yellow', hex: '#f2c318' },
  { id: 'G', name: 'green', hex: '#3cc84a' }, { id: 'P', name: 'purple', hex: '#9b4fd8' }, { id: 'W', name: 'clear', hex: '#dff1ff' },
];
const ORDER = 'RBYGPW';
export const mixKey = (a, b) => [a, b].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join('');
// every pair always gives the same result, so kids can discover them all (15 pairs)
export const MIX = {
  RB: { fx: 'color', to: '#8a3fd0', line: 'mix_rb' }, RY: { fx: 'color', to: '#ff8a1c', line: 'mix_ry' },
  BY: { fx: 'color', to: '#3cc84a', line: 'mix_by' }, YP: { fx: 'rainbow', to: '#ffffff', line: 'mix_yp' },
  RG: { fx: 'boom', to: '#3a3430', line: 'mix_rg' }, BP: { fx: 'boom', to: '#3a3430', line: 'mix_bp' },
  BW: { fx: 'foam', to: '#7fc4ff', line: 'mix_bw' }, YG: { fx: 'foam', to: '#d8f04a', line: 'mix_yg' },
  YW: { fx: 'crystals', to: '#ffd84a', line: 'mix_yw' }, RP: { fx: 'crystals', to: '#e8324a', line: 'mix_rp' },
  GW: { fx: 'glow', to: '#6aff5a', line: 'mix_gw' }, BG: { fx: 'glow', to: '#4ad8ff', line: 'mix_bg' },
  PW: { fx: 'smoke', to: '#b98ae8', line: 'mix_pw' }, GP: { fx: 'smoke', to: '#5ad86a', line: 'mix_gp' },
  RW: { fx: 'fizz', to: '#ff8ab0', line: 'mix_rw' },
};
export const STATIONS = [
  { id: 'mix', icon: 'beaker', col: '#3cc84a', x: 0, z: 3.7, r: 2.1, intro: 'lab_pick' },
  { id: 'reactor', icon: 'reactor', col: '#ff6a3a', x: -5.0, z: 2.7, r: 1.9, intro: 'reactor_intro' },
  { id: 'tesla', icon: 'bolt', col: '#8fd8ff', x: 5.0, z: 2.6, r: 1.9, intro: 'tesla_intro' },
  { id: 'tank', icon: 'tank', col: '#4ad8a0', x: -5.5, z: 0.0, r: 1.8, intro: 'tank_intro' },
  { id: 'micro', icon: 'microscope', col: '#f4d21b', x: 5.5, z: 0.2, r: 1.8, intro: 'micro_intro' },
  { id: 'volcano', icon: 'volcano', col: '#ff8a3d', x: -4.6, z: -3.1, r: 1.8, intro: 'volcano_intro' },
  { id: 'ooze', icon: 'ooze', col: '#7fe36a', x: 4.6, z: -3.1, r: 1.8, intro: 'ooze_intro' },
];

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); draw(c, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const signTex = () => canvasTex(256, 256, (c) => { c.fillStyle = '#f2c318'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#161616'; c.lineWidth = 12; c.strokeRect(10, 10, 236, 236); picto(c, 'trefoil', 128, 128, 150, '#161616'); });
const hazardTex = () => { const t = canvasTex(128, 32, (c) => { c.fillStyle = '#f2c318'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#161616'; for (let i = -2; i < 8; i++) { c.beginPath(); c.moveTo(i * 24, 32); c.lineTo(i * 24 + 12, 32); c.lineTo(i * 24 + 28, 0); c.lineTo(i * 24 + 16, 0); c.fill(); } }); t.wrapS = THREE.RepeatWrapping; return t; };
const boardTex = () => canvasTex(512, 256, (c) => {
  c.fillStyle = '#23302a'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#8a6a3a'; c.lineWidth = 14; c.strokeRect(0, 0, 512, 256);
  c.fillStyle = 'rgba(240,240,230,.85)'; c.font = 'bold 34px Georgia, serif'; c.fillText('H2O2 + KI = O2 !', 30, 70); c.fillText('E = mc2', 300, 130); c.font = 'bold 26px Georgia, serif'; c.fillText('DO NOT MIX: RED + GREEN', 30, 200);
  c.strokeStyle = 'rgba(240,240,230,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(120, 140, 30, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(120, 140, 60, 18, i * 1.05, 0, 7); c.stroke(); }
});
const screenTex = (seed) => canvasTex(256, 160, (c) => {
  c.fillStyle = '#062010'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#3aff7a'; c.lineWidth = 3; c.beginPath();
  for (let x = 0; x < 256; x += 4) { const y = 80 + Math.sin(x * .05 + seed) * 30 * Math.sin(x * .013 + seed * 2); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.fillStyle = '#3aff7a'; c.font = 'bold 18px monospace'; c.fillText(seed % 2 ? 'CORE TEMP: HOT' : 'GOO LEVEL: 87%', 10, 24); c.fillText('> ' + ['SAFE MODE', 'LAB OK', 'ZZZ...'][seed % 3], 10, 150);
});
const gooTex = () => canvasTex(256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(170,255,90,1)'); g.addColorStop(.55, 'rgba(90,220,60,.85)'); g.addColorStop(1, 'rgba(60,160,40,0)');
  c.fillStyle = g; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = 92 + Math.sin(i * 2.7) * 22 + Math.cos(i * 1.3) * 14; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill();
});
const mixHex = (a, b, k) => { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, k).getHexString(); };

export function buildLabRoom(ctx) {
  const group = new THREE.Group(); group.position.set(X0, 0, Z0); group.visible = false; group.userData.keep = true; ctx.scene.add(group);
  const colliders = [], lights = [], anim = {};
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, ry = 0) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, ry, 0);
  const cyl = (rt, rb, h, mat, x, y, z, seg = 16) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
  const circle = (x, z, r) => colliders.push({ type: 'c', x: X0 + x, z: Z0 + z, r });
  const rect = (x, z, hw, hd, tall = false) => colliders.push({ type: 'b', x: X0 + x, z: Z0 + z, hw, hd, c: 1, s: 0, tall });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdff4f2, roughness: .05, metalness: 0, transparent: true, opacity: .28, depthWrite: false });

  // ---- shell: epoxy floor, tiled walls, ceiling with pipes and tube lights ----
  add(new THREE.PlaneGeometry(W, D), M.concrete(0x8f9a93), 0, 0, 0, -Math.PI / 2, 0, 0, false);
  const wallM = M.concrete2(0xb9c2ba), tileM = M.paint(0xdfe6e0, .35);
  for (const [w, x, z, ry] of [[W, 0, -D / 2, 0], [W, 0, D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, Math.PI / 2]]) {
    box(w, H, .28, wallM, x, H / 2, z, ry);
    const inset = ry ? (x < 0 ? .15 : -.15) : (z < 0 ? .15 : -.15);
    box(w - .1, 1.2, .04, tileM, x + (ry ? inset : 0), .6, z + (ry ? 0 : inset), ry);
  }
  rect(0, -D / 2, W / 2, .14, true); rect(0, D / 2, W / 2, .14, true); rect(-W / 2, 0, .14, D / 2, true); rect(W / 2, 0, .14, D / 2, true);
  add(new THREE.PlaneGeometry(W, D), M.paint(0x59605b, .9), 0, H, 0, Math.PI / 2, 0, 0, false);
  for (const z of [-3.5, 0, 3.5]) cyl(.09, .09, W, M.metal(0x8a8f8a, .5), 0, H - .25, z, 10).rotation.z = Math.PI / 2;
  cyl(.06, .06, D, M.paint(0xc45a2a, .5), -6.5, H - .4, 0, 8).rotation.x = Math.PI / 2;
  const tubes = [];
  for (const [lx, lz] of [[-4, -3], [4, -3], [-4, 2.2], [4, 2.2], [0, -.4]]) {
    box(1.5, .08, .3, M.paint(0xd8dcd8, .5), lx, H - .06, lz);
    tubes.push(box(1.35, .05, .14, M.emissive(0xeaffff, 2.2).clone(), lx, H - .12, lz));
    lights.push({ x: lx, y: 2.7, z: lz, color: 0xdff6ff });
  }
  anim.tubes = tubes;
  // doorway on the south wall (the way back up) with a green door picture above it
  box(1.7, 2.3, .32, M.paint(0x0c100e, .9), 0, 1.15, -D / 2 + .02);
  add(new THREE.PlaneGeometry(.6, .6), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#2fa84a'; c.fillRect(0, 0, 128, 128); picto(c, 'door', 64, 64, 80, '#fff'); }) }), 0, 2.6, -D / 2 + .16, 0, 0, 0, false);
  const entry = { x: X0, z: Z0 - D / 2 + 1.4, heading: 0 };

  // ---- the meltdown spill: glowing goo on the floor, hazard stripes around it ----
  add(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshBasicMaterial({ map: gooTex(), transparent: true, depthWrite: false }), 0, .012, .6, -Math.PI / 2, 0, .3, false);
  const gooGlow = glowSprite('#7aff5a', 3.2, .35); gooGlow.position.set(0, .25, .6); group.add(gooGlow); anim.gooGlow = gooGlow;
  const hz = hazardTex(); hz.repeat.set(6, 1);
  for (const [w, x, z, ry] of [[4.6, 0, -1.4, 0], [4.6, 0, 2.6, 0], [4, -2.3, .6, Math.PI / 2], [4, 2.3, .6, Math.PI / 2]]) add(new THREE.PlaneGeometry(w, .22), new THREE.MeshBasicMaterial({ map: hz }), x, .015, z, -Math.PI / 2, 0, ry, false);

  // ---- MIX: chemical bench on the north wall, fume hood, 6 bottles, the big flask ----
  box(4.6, .9, .95, M.paint(0x34403a, .6), 0, .45, 4.9); box(4.7, .06, 1.0, M.paint(0x161816, .25), 0, .93, 4.88); rect(0, 4.9, 2.3, .5);
  box(4.6, 1.5, .08, M.paint(0xcfd6d0, .4), 0, 1.8, 5.55); box(4.7, .5, 1.0, M.paint(0xd8dcd8, .4), 0, 2.85, 5.05);
  add(new THREE.PlaneGeometry(4.4, 1.2), glass, 0, 1.75, 4.42, 0, 0, 0, false);
  const bottles = BOTTLES.map((b, i) => {
    const x = -1.9 + i * .38 + (i > 2 ? .9 : 0), g = new THREE.Group(); g.position.set(x, .96, 5.05); group.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.11, .12, .34, 14), new THREE.MeshPhysicalMaterial({ color: b.hex, roughness: .1, transparent: true, opacity: .8, emissive: b.hex, emissiveIntensity: .25 })); body.position.y = .17; g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .14, 10), glass); neck.position.y = .4; g.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .05, 10), M.paint(0x161616, .5)); cap.position.y = .49; g.add(cap);
    return g;
  });
  const flask = new THREE.Group(); flask.position.set(0, .96, 4.65); group.add(flask);
  const fGlass = new THREE.Mesh(new THREE.CylinderGeometry(.08, .32, .55, 20, 1, true), glass); fGlass.position.y = .28; flask.add(fGlass);
  const liquidM = new THREE.MeshStandardMaterial({ color: 0xdff1ff, emissive: 0xdff1ff, emissiveIntensity: .2, transparent: true, opacity: .85, roughness: .2 });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, .22, 20), liquidM); liquid.position.y = .12; liquid.visible = false; flask.add(liquid);
  const flaskGlow = glowSprite('#ffffff', 1.6, 0); flaskGlow.position.y = .4; flask.add(flaskGlow);
  const puffs = [];
  for (let i = 0; i < 14; i++) { const s = glowSprite('#ffffff', .5, 0); s.position.set(0, .6, 0); flask.add(s); puffs.push({ s, v: new THREE.Vector3(), life: 0 }); }
  anim.flask = { g: flask, liquid, glow: flaskGlow, puffs, bottles };

  // ---- REACTOR: glass column with the core rod, console with big lights ----
  cyl(.85, .95, .3, M.metal(0x6a706a, .4), -6.5, .15, 4.5, 24); cyl(.85, .85, .2, M.metal(0x6a706a, .4), -6.5, H - .1, 4.5, 24);
  add(new THREE.CylinderGeometry(.75, .75, H - .5, 24, 1, true), glass, -6.5, H / 2, 4.5, 0, 0, 0, false);
  const coreM = new THREE.MeshStandardMaterial({ color: 0x220800, emissive: 0xff4a1a, emissiveIntensity: 2.4 });
  const core = cyl(.22, .22, H - .7, coreM, -6.5, H / 2, 4.5, 16); const coreGlow = glowSprite('#ff5a2a', 3.4, .6); coreGlow.position.set(-6.5, 1.7, 4.5); group.add(coreGlow);
  circle(-6.5, 4.5, .95);
  box(2.0, 1.0, .7, M.paint(0x3a443e, .5), -4.6, .5, 4.1); box(2.0, .1, .8, M.paint(0x262a28, .4), -4.6, 1.02, 4.05).rotation.x = -.35; rect(-4.6, 4.1, 1.0, .4);
  const rLights = [];
  for (let i = 0; i < 6; i++) rLights.push(cyl(.09, .09, .06, new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff3322, emissiveIntensity: 1.6 }), -5.35 + i * .3, 1.08, 3.9, 12));
  box(.9, .55, .05, new THREE.MeshBasicMaterial({ map: screenTex(1) }), -4.6, 1.6, 4.42);
  anim.reactor = { core, coreM, coreGlow, lights: rLights };

  // ---- TESLA COIL: copper coil, torus top, floor safety ring ----
  cyl(.55, .65, .5, M.metal(0x3a3e3a, .45), 6.4, .25, 4.2, 20); cyl(.22, .22, 1.9, M.metal(0xc8733a, .3), 6.4, 1.45, 4.2, 20);
  for (let i = 0; i < 12; i++) cyl(.235, .235, .04, M.metal(0xe09050, .25), 6.4, .65 + i * .14, 4.2, 20);
  add(new THREE.TorusGeometry(.45, .14, 12, 28), M.metal(0xd0d4d0, .2), 6.4, 2.55, 4.2, Math.PI / 2, 0, 0);
  add(new THREE.RingGeometry(1.1, 1.3, 32), new THREE.MeshBasicMaterial({ map: hz, side: THREE.DoubleSide }), 6.4, .016, 4.2, -Math.PI / 2, 0, 0, false);
  circle(6.4, 4.2, .7);
  box(.5, 1.0, .4, M.paint(0x3a3e3a, .5), 4.9, .5, 4.6); const tBtn = cyl(.13, .13, .08, new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2a1a, emissiveIntensity: 1.4 }), 4.9, 1.04, 4.6, 14); rect(4.9, 4.6, .3, .25);
  const arcM = new THREE.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0 });
  const arcs = []; for (let i = 0; i < 6; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(10 * 3), 3)); const l = new THREE.Line(geo, arcM); l.frustumCulled = false; group.add(l); arcs.push(l); }
  const tGlow = glowSprite('#bfe8ff', 2.6, 0); tGlow.position.set(6.4, 2.6, 4.2); group.add(tGlow);
  anim.tesla = { arcs, arcM, glow: tGlow, btn: tBtn, top: new THREE.Vector3(6.4, 2.55, 4.2) };

  // ---- SPECIMEN TANK: a sleepy zombie floating in green water ----
  cyl(.8, .9, .35, M.metal(0x5a605a, .4), -7.0, .17, 0, 24); cyl(.8, .8, .25, M.metal(0x5a605a, .4), -7.0, 2.85, 0, 24);
  add(new THREE.CylinderGeometry(.72, .72, 2.4, 24), new THREE.MeshStandardMaterial({ color: 0x5aff9a, emissive: 0x2ad86a, emissiveIntensity: .35, transparent: true, opacity: .32, depthWrite: false }), -7.0, 1.55, 0, 0, 0, 0, false);
  add(new THREE.CylinderGeometry(.76, .76, 2.5, 24, 1, true), glass, -7.0, 1.55, 0, 0, 0, 0, false);
  const zed = new Figure('daniel'); zed.dress('infected'); zed.root.position.set(-7.0, .55, 0); zed.root.rotation.y = Math.PI / 2; zed.root.scale.setScalar(.82); group.add(zed.root);
  const tankGlow = glowSprite('#7affb0', 2.4, .35); tankGlow.position.set(-7.0, 1.5, 0); group.add(tankGlow);
  const bubbles = []; for (let i = 0; i < 10; i++) { const s = glowSprite('#e8fff0', .12, .7); s.position.set(-7.0 + (Math.random() - .5) * .9, .5 + Math.random() * 2.2, (Math.random() - .5) * .9); group.add(s); bubbles.push(s); }
  circle(-7.0, 0, .9);
  anim.tank = { zed, bubbles, glow: tankGlow, wave: 0 };

  // ---- MICROSCOPE table ----
  box(1.0, .9, 1.4, M.paint(0x6a5a48, .6), 7.2, .45, .2); box(1.05, .05, 1.45, M.paint(0x202220, .3), 7.2, .92, .2); rect(7.2, .2, .55, .75);
  cyl(.16, .2, .06, M.paint(0x161616, .4), 7.1, .97, .2, 16); box(.08, .5, .1, M.paint(0xf0f0ea, .3), 7.25, 1.22, .2).rotation.z = .3;
  cyl(.05, .07, .35, M.paint(0x161616, .3), 7.1, 1.38, .2, 12).rotation.z = .5; cyl(.12, .12, .02, M.metal(0xc0c4c8, .3), 7.0, 1.08, .2, 16);
  const microLamp = glowSprite('#fff6a8', .7, .6); microLamp.position.set(7.0, 1.1, .2); group.add(microLamp);

  // ---- FOAM VOLCANO table ----
  box(1.4, .75, 1.0, M.paint(0x4a5a6a, .6), -6.2, .37, -4.5); rect(-6.2, -4.5, .72, .52);
  add(new THREE.CylinderGeometry(.09, .36, .65, 20, 1, true), glass, -6.2, 1.08, -4.5, 0, 0, 0, false);
  const vLiquid = cyl(.26, .34, .2, new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0xff8a3d, emissiveIntensity: .3, transparent: true, opacity: .85 }), -6.2, .87, -4.5, 20);
  const foamM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, emissive: 0xffffff, emissiveIntensity: .05 });
  const foamBlobs = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.16 + Math.random() * .1, 12, 10), foamM); m.visible = false; m.position.set(-6.2, 1.4, -4.5); group.add(m); foamBlobs.push({ m, v: new THREE.Vector3(), life: 0 }); }
  anim.volcano = { liquid: vLiquid, foamM, blobs: foamBlobs, t: 0 };

  // ---- OOZE MAKER: machine + crank + glowing jar ----
  box(1.2, 1.3, .9, M.paint(0x3a5a3a, .55), 6.4, .65, -4.6); rect(6.4, -4.6, .62, .48);
  const wheel = add(new THREE.TorusGeometry(.26, .04, 8, 24), M.metal(0xc0c4c8, .3), 5.75, .95, -4.6, 0, Math.PI / 2, 0);
  const handle = cyl(.04, .04, .22, M.paint(0xd8392c, .4), 5.65, 1.2, -4.6, 8); handle.rotation.z = Math.PI / 2;
  cyl(.06, .06, .5, M.metal(0x8a8f8a, .4), 6.4, 1.55, -4.6, 8);
  add(new THREE.CylinderGeometry(.22, .22, .45, 18, 1, true), glass, 6.0, 1.55, -4.1, 0, 0, 0, false);
  const oozeM = new THREE.MeshStandardMaterial({ color: 0x7aff5a, emissive: 0x5aff3a, emissiveIntensity: 1.2, transparent: true, opacity: .9 });
  const ooze = cyl(.2, .2, .42, oozeM, 6.0, 1.34, -4.1, 18); ooze.scale.y = .05; const oozeGlow = glowSprite('#7aff5a', 1.4, .2); oozeGlow.position.set(6.0, 1.55, -4.1); group.add(oozeGlow);
  anim.ooze = { wheel, handle, ooze, oozeM, glow: oozeGlow };

  // ---- decor: lockers, jar shelves, terminal, chalkboard, signs, cables, crate ----
  for (let i = 0; i < 3; i++) { box(.5, 1.9, .5, M.paint(0x5a6a7a, .5), -7.6, .95, -3.0 + i * .55); box(.02, .3, .02, M.metal(0xc0c4c8, .3), -7.34, 1.0, -3.0 + i * .55); }
  rect(-7.6, -2.45, .28, .85);
  for (const sx of [-1, 1]) {
    box(2.4, .05, .4, M.paint(0x6a5a48, .6), sx * 4.6, 1.3, -5.65); box(2.4, .05, .4, M.paint(0x6a5a48, .6), sx * 4.6, 1.9, -5.65);
    for (let i = 0; i < 6; i++) { const jc = [0x7aff9a, 0xffd84a, 0xb98ae8, 0x7fc4ff, 0xff8ab0, 0xd8f04a][(i + (sx > 0 ? 3 : 0)) % 6]; cyl(.09, .09, .26, new THREE.MeshStandardMaterial({ color: jc, emissive: jc, emissiveIntensity: .35, transparent: true, opacity: .8 }), sx * 4.6 - 1.0 + i * .4, 1.46 + (i % 2) * .6, -5.65, 10); }
    rect(sx * 4.6, -5.65, 1.2, .22);
  }
  box(.6, 1.1, 1.6, M.paint(0x4a504a, .5), 7.5, .55, -2.2); rect(7.5, -2.2, .32, .82);
  box(.05, .6, 1.4, new THREE.MeshBasicMaterial({ map: screenTex(2) }), 7.18, 1.45, -2.2);
  add(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: boardTex() }), -7.84, 1.9, -1.9, 0, Math.PI / 2, 0, false);
  const st = signTex();
  for (const [x, y, z, ry] of [[-2.6, 2.2, D / 2 - .16, Math.PI], [2.6, 2.2, D / 2 - .16, Math.PI], [7.84, 2.2, 2.4, -Math.PI / 2], [-2.4, 2.2, -D / 2 + .16, 0], [2.4, 2.2, -D / 2 + .16, 0]]) add(new THREE.PlaneGeometry(.6, .6), new THREE.MeshBasicMaterial({ map: st }), x, y, z, 0, ry, 0, false);
  for (const [x, z, l, r] of [[-3.2, 4.2, 3, .3], [3.4, -1.4, 4, -.4], [-2.6, -2.2, 3, 1.2]]) cyl(.035, .035, l, M.rubber(0x161616), x, .04, z, 6).rotation.set(Math.PI / 2, 0, r);
  box(.8, .6, .8, M.rust(0x9a8a70), 2.6, .3, -4.9, .3); rect(2.6, -4.9, .45, .45);

  // ---- golden GP-5 prize (kept from v0.11) ----
  cyl(.45, .55, .5, M.concrete(0x9a968c), -2.8, .25, -4.4, 14); circle(-2.8, -4.4, .55);
  const gold = makePickup('gp5');
  gold.traverse(o => { if (o.isMesh && o.material && o.material.color) { const n = o.material.clone(); n.color.set(0xf2c318); if (n.metalness != null) { n.metalness = .7; n.roughness = .3; } o.material = n; } });
  gold.position.set(-2.8, .7, -4.4); gold.scale.setScalar(1.7); group.add(gold);
  const prizeGlow = glowSprite('#ffd21a', 2.2, .7); prizeGlow.position.set(-2.8, 1.15, -4.4); group.add(prizeGlow);
  const prizeSpot = { x: X0 - 2.8, z: Z0 - 3.4, r: 1.3, act: 'prize' };

  // station floor rings (glow when you're close)
  const rings = STATIONS.map(s => add(new THREE.RingGeometry(.55, .75, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(s.col), transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide }), s.x, .02, s.z, -Math.PI / 2, 0, 0, false));

  return {
    group, colliders, lights: lights.map(l => ({ ...l, x: X0 + l.x, z: Z0 + l.z })), entry, anim, gold, prizeGlow, rings,
    spots: STATIONS.map(s => ({ ...s, x: X0 + s.x, z: Z0 + s.z })), prizeSpot,
    bounds: { x0: X0 - W / 2, x1: X0 + W / 2, z0: Z0 - D / 2, z1: Z0 + D / 2 },
  };
}

// Erlenmeyer flask outline in a w x h box (2D station panel)
function flaskPath(c, w, h) {
  const cx = w / 2, top = h * .12, neckW = w * .1, baseW = w * .36, bot = h * .9, sh = h * .42;
  c.beginPath(); c.moveTo(cx - neckW, top); c.lineTo(cx - neckW, sh); c.lineTo(cx - baseW, bot - 14); c.quadraticCurveTo(cx - baseW, bot, cx - baseW + 14, bot); c.lineTo(cx + baseW - 14, bot); c.quadraticCurveTo(cx + baseW, bot, cx + baseW, bot - 14); c.lineTo(cx + neckW, sh); c.lineTo(cx + neckW, top); c.closePath();
  return { cx, top, neckW, baseW, bot, sh };
}

export const BunkerLab = {
  built: false, inside: false, t: 0, station: null, mixSel: [], busy: false,
  build(ctx) {
    if (this.built) return this; this.built = true; this.ctx = ctx;
    this.room = buildLabRoom(ctx);
    this.lights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xdff6ff, 0, 14, 1.2); l.userData.keep = true; ctx.scene.add(l); return l; });
    this.flash = new THREE.PointLight(0xbfe8ff, 0, 10, 1.4); this.flash.userData.keep = true; ctx.scene.add(this.flash);
    const bar = this.bar = document.createElement('div'); bar.id = 'labbar';
    bar.innerHTML = STATIONS.map(s => `<button data-st="${s.id}" aria-label="${s.id}" style="--c:${s.col}"><img alt="" src="${iconURL(s.icon, { bg: s.col, ring: '#161616', size: 128, col: '#161616' })}"></button>`).join('');
    document.body.appendChild(bar);
    bar.querySelectorAll('button').forEach(b => bindPress(b, () => this.goStation(b.dataset.st)));
    const ov = this.ov = document.createElement('div'); ov.id = 'labov';
    ov.innerHTML = `<div class="lab-panel"><button class="lab-x" aria-label="close"><img alt="" src="${iconURL('close', { col: '#fff', size: 96 })}"></button><div class="lab-head"><img alt=""></div><div class="lab-body"></div></div>`;
    document.body.appendChild(ov);
    bindPress(ov.querySelector('.lab-x'), () => this.closeStation());
    const boom = this.boomEl = document.createElement('div'); boom.id = 'labboom'; boom.innerHTML = '<i class="fl"></i><i class="soot"></i>'; document.body.appendChild(boom);
    return this;
  },
  // ---------- enter / leave ----------
  goIn(fromTest) {
    const ctx = this.ctx; if (this.inside || ctx.realm !== 'world') return;
    ctx.ui.fade(true); ctx.Sfx.creak(); ctx.autoWalk = null;
    const go = () => {
      if (this.inside || ctx.realm !== 'world') return;
      const dg = ctx.danger; if (dg && (dg.state === 'warn' || dg.state === 'active')) dg.succeed(); // the lab is a safe place
      ctx.setOutdoors(false); ctx.realm = 'bunker'; ctx.realmOwner = this; this.inside = true; this.armExit = false;
      const it = this.room; it.group.visible = true; ctx.world.colliders.push(...it.colliders);
      this.saveCam = { dist: ctx.controls.dist, pitch: ctx.controls.tPitch }; ctx.controls.dist = 3.6; ctx.controls.tPitch = .32;
      this.saveFog = { col: ctx.scene.fog.color.getHex(), den: ctx.scene.fog.density };
      ctx.scene.background = new THREE.Color(0x0e1410); ctx.scene.fog.color.set(0x18221c); ctx.scene.fog.density = .012;
      it.lights.forEach((l, i) => { const L = this.lights[i]; if (!L) return; L.position.set(l.x, l.y, l.z); L.color.set(l.color); L.intensity = 7; });
      ctx.place(it.entry.x, it.entry.z, it.entry.heading);
      ctx.Sfx.labHum && ctx.Sfx.labHum(true);
      const first = !ctx.save.labSaid; if (first) { ctx.save.labSaid = true; ctx.save.write(); }
      ctx.Narrator.play(first ? 'lab_intro' : 'lab_back', { prio: 6 });
      this.bar.classList.add('on'); document.body.classList.add('inlab');
      ctx.ui.clearAction && ctx.ui.clearAction();
      ctx.ui.setExit(() => this.station ? this.closeStation() : this.exit());
      setTimeout(() => ctx.ui.fade(false), 140);
    };
    fromTest ? go() : setTimeout(go, 380);
  },
  leaveRealm(instant) {
    const ctx = this.ctx; if (!this.inside) return;
    this.closeStation();
    this.room.group.visible = false;
    const set = new Set(this.room.colliders); ctx.world.colliders = ctx.world.colliders.filter(x => !set.has(x));
    this.lights.forEach(l => l.intensity = 0); this.flash.intensity = 0;
    if (this.saveCam) { ctx.controls.dist = this.saveCam.dist; ctx.controls.tPitch = this.saveCam.pitch; }
    if (this.saveFog) { ctx.scene.fog.color.setHex(this.saveFog.col); ctx.scene.fog.density = this.saveFog.den; }
    ctx.setOutdoors(true); ctx.realm = 'world'; ctx.realmOwner = null; this.inside = false; ctx.autoWalk = null;
    if (ctx.Narrator.stop && /^(lab_|mix_|volcano_|ooze_|tesla_|micro_|tank_|reactor_)/.test(ctx.Narrator.id || '')) ctx.Narrator.stop();
    this.bar.classList.remove('on'); this.boomEl.className = ''; document.body.classList.remove('inlab', 'labopen');
    ctx.Sfx.labHum && ctx.Sfx.labHum(false);
    ctx.ui.setExit(null);
    if (!instant) {
      const b = ctx.GAMES.find(g => g.id === 'bunker'); const s = b && b.exitSpot ? b.exitSpot() : { x: b.pos.x, z: b.pos.z + 2 };
      if (b) b.armed = false;
      ctx.place(s.x, s.z, b && b.c0 ? b.c0.ry : 0);
    }
  },
  exit() { const ctx = this.ctx; if (!this.inside || this._exiting) return; this._exiting = true; ctx.ui.fade(true); ctx.Sfx.creak(); setTimeout(() => { this._exiting = false; this.leaveRealm(false); setTimeout(() => ctx.ui.fade(false), 120); }, 380); },
  near(id) { const p = this.ctx.hero.pos, s = this.room.spots.find(x => x.id === id); return !!s && Math.hypot(p.x - s.x, p.z - s.z) < s.r; },
  // tap a station picture: open it if you're close, otherwise walk there first
  goStation(id) {
    const ctx = this.ctx; if (!this.inside || this.station) return;
    ctx.Narrator.unlock && ctx.Narrator.unlock(); ctx.Sfx.unlock && ctx.Sfx.unlock();
    const s = this.room.spots.find(x => x.id === id); if (!s) return;
    if (this.near(id)) return this.openStation(id);
    ctx.Sfx.click();
    ctx.walkTo(s.x, s.z, () => { if (this.inside && !this.station) this.openStation(id); }, { r: .5, max: 12 });
  },
  // ---------- station panel ----------
  openStation(id) {
    const ctx = this.ctx, s = STATIONS.find(x => x.id === id); if (!s || !this.inside) return;
    ctx.autoWalk = null; this.station = id; this.busy = false; this.mixSel = []; this.fx = null; this.ftime = 0;
    const ov = this.ov; ov.dataset.st = id; ov.querySelector('.lab-head img').src = iconURL(s.icon, { bg: s.col, ring: '#161616', size: 128 });
    const body = ov.querySelector('.lab-body'); body.innerHTML = this.bodyHTML(id); ov.classList.add('on'); document.body.classList.add('labopen');
    this.cv = body.querySelector('canvas'); this.c = this.cv && this.cv.getContext('2d');
    this.bindBody(id, body);
    if (ctx.Narrator.stop) ctx.Narrator.stop(); // a new station always gets its own voice line right away
    ctx.Narrator.play(s.intro, { prio: 5 });
    if (!(ctx.save.labUsed || []).includes(id)) { ctx.save.labUsed = [...(ctx.save.labUsed || []), id]; ctx.save.write(); ctx.points.add('lab_use_' + id, 5, null, { icon: s.icon, color: s.col }); }
    if (id === 'ooze') { this.oozeFill = this.oozeFill || 0; this.oozeHue = this.oozeHue || 0; }
    if (id === 'micro') this.newGerms();
    if (id === 'tank') this.tankT = -10;
    if (id === 'reactor') this.resetReactor();
  },
  closeStation() {
    if (!this.station) return; this.station = null; this.ov.classList.remove('on'); document.body.classList.remove('labopen'); this.ov.querySelector('.lab-body').innerHTML = ''; this.cv = null; this.c = null; this.fx = null; this.busy = false;
  },
  bodyHTML(id) {
    const cv = `<canvas class="lab-cv" width="420" height="420"></canvas>`;
    if (id === 'mix') return `<div class="lab-row">${cv}<div class="lab-side"><div class="lm-bottles">${BOTTLES.map(b => `<button class="lm-b" data-b="${b.id}" aria-label="${b.name}" style="--c:${b.hex}"><img alt="" src="${iconURL('flask', { col: b.hex, size: 128 })}"></button>`).join('')}</div><div class="lm-found">${Object.keys(MIX).map(k => `<i data-k="${k}"></i>`).join('')}</div></div></div>`;
    if (id === 'volcano') return `<div class="lab-row">${cv}<div class="lab-side"><div class="lv-cols">${['#ff8a3d', '#2f7fe8', '#e8392c', '#3cc84a', '#9b4fd8', '#f2c318'].map(c => `<button class="lv-c" data-c="${c}" aria-label="color" style="--c:${c}"></button>`).join('')}</div><button class="lab-big" data-go="1" aria-label="go"><img alt="" src="${iconURL('volcano', { col: '#161616', size: 128 })}"></button></div></div>`;
    if (id === 'ooze') return `<div class="lab-row">${cv}<div class="lab-side"><button class="lab-big crank" data-go="1" aria-label="crank"><img alt="" src="${iconURL('restart', { col: '#161616', size: 128 })}"></button></div></div>`;
    if (id === 'tesla') return `<div class="lab-row">${cv}<div class="lab-side"><button class="lab-big red" data-go="1" aria-label="zap"><img alt="" src="${iconURL('bolt', { col: '#fff', size: 128 })}"></button></div></div>`;
    if (id === 'micro' || id === 'tank') return `<div class="lab-row solo">${cv}</div>`;
    if (id === 'reactor') return `<div class="lab-row">${cv}<div class="lab-side"><div class="lr-btns">${[0, 1, 2, 3, 4, 5].map(i => `<button class="lr-b" data-i="${i}" aria-label="light ${i + 1}"></button>`).join('')}</div></div></div>`;
    return cv;
  },
  bindBody(id, body) {
    if (id === 'mix') { body.querySelectorAll('.lm-b').forEach(b => bindPress(b, () => this.pickBottle(b.dataset.b))); this.paintFound(); }
    if (id === 'volcano') { this.vCol = '#ff8a3d'; body.querySelectorAll('.lv-c').forEach(b => bindPress(b, () => { this.vCol = b.dataset.c; body.querySelectorAll('.lv-c').forEach(x => x.classList.toggle('on', x === b)); this.ctx.Sfx.click(); })); body.querySelector('.lv-c').classList.add('on'); bindPress(body.querySelector('[data-go]'), () => this.erupt()); }
    if (id === 'ooze') bindPress(body.querySelector('[data-go]'), () => this.crank());
    if (id === 'tesla') bindPress(body.querySelector('[data-go]'), () => this.zap());
    if (id === 'micro') bindPress(this.cv, (e) => this.tapGerm(e));
    if (id === 'tank') bindPress(this.cv, () => this.knockTank());
    if (id === 'reactor') body.querySelectorAll('.lr-b').forEach(b => bindPress(b, () => this.pressLight(+b.dataset.i)));
  },
  // ---------- MIX ----------
  paintFound() {
    const found = new Set(this.ctx.save.labFound || []);
    this.ov.querySelectorAll('.lm-found i').forEach(i => { const k = i.dataset.k; i.classList.toggle('on', found.has(k)); if (found.has(k)) i.style.background = MIX[k].fx === 'rainbow' ? 'linear-gradient(90deg,#e8392c,#f2c318,#3cc84a,#2f7fe8,#9b4fd8)' : MIX[k].to; });
  },
  pickBottle(id) {
    const ctx = this.ctx; if (this.station !== 'mix' || this.busy) return;
    const b = BOTTLES.find(x => x.id === id); if (!b) return;
    const el = this.ov.querySelector(`.lm-b[data-b="${id}"]`);
    if (this.mixSel[0] === id) { this.mixSel = []; if (el) el.classList.remove('sel'); this.fx = null; return; } // tap the same one again = put it back
    ctx.Sfx.pour(); if (el) { el.classList.add('sel'); setTimeout(() => el.classList.remove('sel'), 900); }
    this.mixSel.push(id);
    const f = this.room.anim.flask; f.liquid.visible = true;
    if (this.mixSel.length === 1) {
      this.fx = { kind: 'pour', col: b.hex, t: 0 }; this.fx3d = null; f.liquid.material.color.set(b.hex); f.liquid.material.emissive.set(b.hex); f.liquid.scale.y = .6;
      if ((this.mixes || 0) < 2) ctx.Narrator.play('lab_pick2', { prio: 6 });
      return;
    }
    const [a, c] = this.mixSel; this.mixSel = []; this.busy = true;
    const key = mixKey(a, c), r = MIX[key], ca = BOTTLES.find(x => x.id === a).hex, cb = b.hex, mid = mixHex(ca, cb, .5);
    this.fx = { kind: 'pour2', col: mid, t: 0 };
    f.liquid.scale.y = 1; f.liquid.material.color.set(mid); f.liquid.material.emissive.set(mid);
    this.mixes = (this.mixes || 0) + 1;
    setTimeout(() => this.react(key, r, mid), 650);
  },
  react(key, r, start) {
    const ctx = this.ctx; if (!this.inside) { this.busy = false; return; }
    this.lastMix = key;
    this.fx = { kind: r.fx, col: start, to: r.to, t: 0, seed: Math.random() * 100 };
    this.fx3d = { kind: r.fx, to: r.to, t: 0 };
    const f = this.room.anim.flask;
    if (r.fx !== 'boom' && r.fx !== 'rainbow') { f.liquid.material.color.set(r.to); f.liquid.material.emissive.set(r.to); }
    const S = ctx.Sfx;
    ({ fizz: () => S.fizz(1.8), foam: () => S.foam(), color: () => S.sparkle(), rainbow: () => S.sparkle(), glow: () => { S.tone(220, 1.2, { g: .08, type: 'sine', slide: 2 }); S.sparkle(); }, smoke: () => S.burst({ dur: .8, f: 600, q: .4, g: .2, type: 'lowpass' }), crystals: () => { S.sparkle(); setTimeout(() => S.sparkle(), 300); }, boom: () => this.boom() })[r.fx]();
    ctx.Narrator.play(r.line, { prio: 6 });
    // discoveries: points the first time, the Lab mission after 5, a big cheer at all 15
    const found = new Set(ctx.save.labFound || []);
    if (!found.has(key)) {
      found.add(key); ctx.save.labFound = [...found]; ctx.save.write();
      ctx.points.add('lab_mix_' + key, 3, null, { icon: 'beaker', color: r.fx === 'boom' ? '#8a8078' : r.to });
      this.paintFound();
      const el = this.ov.querySelector(`.lm-found i[data-k="${key}"]`); if (el) { el.classList.add('new'); setTimeout(() => el.classList.remove('new'), 1500); }
      if (found.size === 5) { if (ctx.ranks) ctx.ranks.mission('lab'); setTimeout(() => { ctx.Narrator.play('lab_found5', { prio: 6, queue: true }); ctx.ui.celebrate(); ctx.Sfx.win(); }, 300); }
      if (found.size === Object.keys(MIX).length) setTimeout(() => { ctx.Narrator.play('lab_allfound', { prio: 6, queue: true }); ctx.ui.celebrate(); ctx.Sfx.win(); ctx.points.add('lab_all', 20, null, { icon: 'star', color: '#f2c318' }); }, 400);
    }
    // endless supply: ready for the next pour soon
    setTimeout(() => { this.busy = false; }, r.fx === 'boom' ? 2400 : 1800);
  },
  boom() {
    const ctx = this.ctx; ctx.Sfx.boom(); this.boomCount = (this.boomCount || 0) + 1;
    const el = this.boomEl; el.className = ''; void el.offsetWidth; el.className = 'on';
    clearTimeout(this._boomTO); this._boomTO = setTimeout(() => { el.className = 'fade'; setTimeout(() => { if (el.className === 'fade') el.className = ''; }, 1600); }, 2800);
    const f = this.room.anim.flask.g.getWorldPosition(new THREE.Vector3()); this.flash.color.set(0xffe6b0); this.flash.position.set(f.x, f.y + .8, f.z); this.flash.intensity = 30;
  },
  // ---------- VOLCANO ----------
  erupt() {
    const ctx = this.ctx; if (this.busy) return; this.busy = true;
    ctx.Sfx.foam(); setTimeout(() => ctx.Sfx.foam(), 400);
    this.vCount = (this.vCount || 0) + 1; ctx.Narrator.play(this.vCount % 2 ? 'volcano_go' : 'volcano_go2', { prio: 5 });
    this.fx = { kind: 'volcano', col: this.vCol, t: 0 };
    const v = this.room.anim.volcano; v.foamM.color.set(this.vCol).lerp(new THREE.Color(0xffffff), .45); v.liquid.material.color.set(this.vCol); v.liquid.material.emissive.set(this.vCol);
    v.blobs.forEach((b, i) => { b.life = -i * .08 - .001; b.m.visible = false; b.m.position.set(-6.2, 1.4, -4.5); b.v.set((Math.random() - .5) * .9, 2.6 + Math.random() * 1.2, (Math.random() - .5) * .9); });
    setTimeout(() => { this.busy = false; }, 2400);
  },
  // ---------- OOZE ----------
  crank() {
    const ctx = this.ctx; if (this.busy) return;
    ctx.Sfx.crank(); setTimeout(() => ctx.Sfx.bloop(), 200);
    this.oozeFill = Math.min(1, (this.oozeFill || 0) + .25); this.crankSpin = 1;
    if (this.oozeFill < 1 && !this.oozeSaid) { this.oozeSaid = true; ctx.Narrator.play('ooze_crank', { prio: 4 }); }
    if (this.oozeFill >= 1) {
      this.busy = true; this.blobT = 0; ctx.Narrator.play('ooze_full', { prio: 5 }); [0, 250, 500].forEach(ms => setTimeout(() => ctx.Sfx.bloop(), ms));
      this.oozeMade = (this.oozeMade || 0) + 1;
      setTimeout(() => { this.oozeFill = 0; this.oozeHue = ((this.oozeHue || 0) + 1) % 4; this.blobT = null; this.busy = false; }, 2600);
    }
  },
  // ---------- TESLA ----------
  zap() {
    const ctx = this.ctx; if (this.busy) return; this.busy = true;
    this.zapT = 0; ctx.Sfx.zap(1.8); this.zCount = (this.zCount || 0) + 1;
    ctx.Narrator.play(this.zCount % 2 ? 'tesla_zap' : 'tesla_zap2', { prio: 5 });
    setTimeout(() => { this.busy = false; }, 2000);
  },
  // ---------- MICROSCOPE ----------
  newGerms() {
    const cols = ['#9b4fd8', '#7a9a3a', '#c84a8a', '#5a7ad8', '#8a6a3a', '#3aa88a'];
    this.germs = cols.map((c, i) => { const a = i / cols.length * 6.283 + Math.random() * .4, r = 70 + Math.random() * 70; return { x: 210 + Math.cos(a) * r, y: 210 + Math.sin(a) * r, r: 30 + Math.random() * 8, col: c, ph: Math.random() * 6, cured: 0 }; });
  },
  tapGerm(e) {
    if (!this.cv || !this.germs) return;
    const rc = this.cv.getBoundingClientRect(), k = this.cv.width / rc.width, x = (e.clientX - rc.left) * k, y = (e.clientY - rc.top) * k;
    let best = null, bd = 1e9;
    for (const g of this.germs) { if (g.cured) continue; const d = Math.hypot(x - g.x, y - g.y); if (d < bd) { bd = d; best = g; } }
    if (!best || bd > best.r + 60) return; // big forgiving hit area
    this.cureGerm(best);
  },
  cureGerm(g) {
    const ctx = this.ctx; if (!g || g.cured) return; g.cured = .001; ctx.Sfx.pop(); ctx.Sfx.sparkle();
    const left = this.germs.filter(x => !x.cured).length;
    if (left === 0) { ctx.Narrator.play('micro_done', { prio: 5 }); ctx.ui.celebrate(); setTimeout(() => { if (this.station === 'micro') this.newGerms(); }, 3500); if (!ctx.points.has('lab_germs')) ctx.points.add('lab_germs', 10, null, { icon: 'microscope', color: '#f4d21b' }); }
    else if (left === 5) ctx.Narrator.play('micro_cure', { prio: 4 });
  },
  // ---------- TANK ----------
  knockTank() {
    const ctx = this.ctx; if (this.tankT > -1 && this.tankT < 2.8) return;
    ctx.Sfx.knock(); this.tankT = 0; this.knocks = (this.knocks || 0) + 1;
    ctx.Narrator.play(this.knocks % 2 ? 'tank_tap1' : 'tank_tap2', { prio: 5 });
    this.room.anim.tank.wave = 2.6;
  },
  // ---------- REACTOR ----------
  resetReactor() { this.rOn = [true, true, true, true, true, true]; this.rDone = false; this.ov.querySelectorAll('.lr-b').forEach(b => b.classList.remove('done')); },
  pressLight(i) {
    const ctx = this.ctx; if (!this.rOn || !this.rOn[i] || this.rDone) return;
    this.rOn[i] = false; ctx.Sfx.beep(440 + i * 110); const b = this.ov.querySelector(`.lr-b[data-i="${i}"]`); if (b) b.classList.add('done');
    if (this.rOn.every(v => !v)) {
      this.rDone = true; ctx.Sfx.chime(); ctx.Narrator.play('reactor_ok', { prio: 6 }); ctx.ui.celebrate();
      if (!ctx.points.has('lab_reactor')) ctx.points.add('lab_reactor', 10, null, { icon: 'reactor', color: '#5ac8ff' });
      setTimeout(() => { if (this.station === 'reactor') this.resetReactor(); else this.rOn = null; }, 7000);
    }
  },
  heat() { return this.rOn ? this.rOn.filter(Boolean).length / 6 : 1; },
  tryPrize() {
    const ctx = this.ctx; if (ctx.save.bunkerPrize) { this.room.gold.visible = false; this.room.prizeGlow.visible = false; return; }
    const p = ctx.hero.pos, s = this.room.prizeSpot; if (Math.hypot(p.x - s.x, p.z - s.z) > s.r) return;
    ctx.save.bunkerPrize = true; ctx.save.write();
    this.room.gold.visible = false; this.room.prizeGlow.visible = false;
    ctx.points.add('bunker_prize', 20, 'bunker_prize', { icon: 'gp5', color: '#f2c318' });
    ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write(); ctx.Sfx.win(); ctx.ui.celebrate();
  },
  // ---------- per-frame ----------
  update(dt, ctx) {
    if (!this.inside) return;
    this.t += dt; const A = this.room.anim, t = this.t;
    const p = ctx.hero.pos, e = this.room.entry, b = this.room.bounds;
    // keep the explorer inside the room no matter what (and never NaN)
    if (!isFinite(p.x) || !isFinite(p.z)) ctx.place(e.x, e.z, 0);
    else { p.x = Math.min(b.x1 - .45, Math.max(b.x0 + .45, p.x)); p.z = Math.min(b.z1 - .45, Math.max(b.z0 + .45, p.z)); }
    // walk back out through the doorway (armed once you've stepped away from it)
    if (Math.hypot(p.x - e.x, p.z - e.z) > 1.2) this.armExit = true;
    if (this.armExit && !this.station && p.z < Z0 - D / 2 + .75 && Math.abs(p.x - X0) < 1.1) { this.armExit = false; this.exit(); return; }
    // ambience
    A.tubes.forEach((m, i) => { m.material.emissiveIntensity = (i === 2 && Math.sin(t * 13) > .6 && Math.sin(t * 1.7) > .3) ? .3 : 2.2; });
    A.gooGlow.material.opacity = .28 + .12 * Math.sin(t * 1.6);
    // station rings + bar highlight
    this.room.rings.forEach((r, i) => { const near = this.near(STATIONS[i].id); r.material.opacity = near ? .85 + .15 * Math.sin(t * 6) : .35; r.scale.setScalar(near ? 1.15 : 1); });
    this.bar.querySelectorAll('button').forEach(bt => bt.classList.toggle('near', this.near(bt.dataset.st)));
    if (this.room.gold.visible) { this.room.gold.rotation.y += dt * .6; this.room.prizeGlow.material.opacity = .45 + .3 * Math.sin(t * 3); }
    this.tryPrize();
    // reactor core: hot red -> cool blue as lights are pressed
    const heat = this.heat(), cc = new THREE.Color(0x3ab8ff).lerp(new THREE.Color(0xff4a1a), heat);
    A.reactor.coreM.emissive.copy(cc); A.reactor.coreM.emissiveIntensity = 2 + Math.sin(t * (2 + heat * 6)) * .6 * (.3 + heat);
    A.reactor.coreGlow.material.color.copy(cc);
    A.reactor.lights.forEach((m, i) => { const on = !this.rOn || this.rOn[i]; m.material.emissive.setHex(on ? 0xff3322 : 0x33ff66); m.material.emissiveIntensity = on ? (Math.sin(t * 5 + i) > 0 ? 2 : .6) : 1.6; });
    // tank: bubbles + sleepy zombie bob, a wave after a knock
    const T = A.tank; T.bubbles.forEach((s, i) => { s.position.y += dt * (.35 + (i % 3) * .12); if (s.position.y > 2.7) s.position.y = .55; });
    T.zed.root.position.y = .55 + Math.sin(t * .8) * .05; T.zed.update(dt, 0, {});
    const B = T.zed.rig.bones; B.head.rotation.x += .45; B.chest.rotation.x += .12; B.shL.rotation.x += .15; B.shR.rotation.x += .15;
    if (T.wave > 0) { T.wave -= dt; const k = Math.max(0, Math.min(1, T.wave, 2.6 - T.wave)); B.head.rotation.x -= .55 * k; B.shR.rotation.x -= 2.4 * k; B.shR.rotation.z += .4 * k; B.elR.rotation.x -= .6 * k + Math.sin(t * 10) * .25 * k; }
    // ooze machine
    const O = A.ooze; this.crankSpin = Math.max(0, (this.crankSpin || 0) - dt); O.wheel.rotation.x += dt * this.crankSpin * 12; O.handle.position.y = 1.2 + Math.sin(O.wheel.rotation.x) * .05;
    const oz = this.oozeFill || 0; O.ooze.scale.y += (Math.max(.05, oz) - O.ooze.scale.y) * (1 - Math.exp(-dt * 4)); O.ooze.position.y = 1.13 + .21 * O.ooze.scale.y;
    const oc = new THREE.Color(['#7aff5a', '#5ad8ff', '#ff6ad8', '#ffd84a'][this.oozeHue || 0]); O.oozeM.color.copy(oc); O.oozeM.emissive.copy(oc); O.glow.material.color.copy(oc); O.glow.material.opacity = .15 + oz * .5;
    // tesla arcs
    const Z = A.tesla; if (this.zapT != null) { this.zapT += dt; if (this.zapT > 1.9) this.zapT = null; }
    const zapping = this.zapT != null;
    Z.arcM.opacity = zapping ? .95 : 0; Z.glow.material.opacity = zapping ? .5 + Math.random() * .5 : 0; Z.btn.material.emissiveIntensity = zapping ? 3 : 1.2 + Math.sin(t * 4) * .4;
    if (zapping) {
      Z.arcs.forEach(l => { const a = l.geometry.attributes.position, ang = Math.random() * 6.283, len = 1 + Math.random() * 1.2, dy = -.4 - Math.random() * 1.6; for (let k = 0; k < 10; k++) { const f = k / 9, j = k ? 1 : 0; a.setXYZ(k, Z.top.x + Math.cos(ang) * len * f + (Math.random() - .5) * .18 * j, Z.top.y + dy * f * f + (Math.random() - .5) * .14, Z.top.z + Math.sin(ang) * len * f + (Math.random() - .5) * .18 * j); } a.needsUpdate = true; });
      this.flash.color.set(0xbfe8ff); this.flash.position.set(X0 + Z.top.x, Z.top.y, Z0 + Z.top.z); this.flash.intensity = 10 + Math.random() * 22;
    } else if (this.flash.intensity > 0) this.flash.intensity = Math.max(0, this.flash.intensity - dt * 40);
    // volcano foam blobs
    A.volcano.blobs.forEach(bl => { if (bl.life === 0) return; bl.life += dt; if (bl.life < 0) return; if (bl.life > 4) { bl.m.visible = false; bl.life = 0; return; } bl.m.visible = true; bl.v.y -= 3.6 * dt; bl.m.position.addScaledVector(bl.v, dt); if (bl.m.position.y < .96) { bl.m.position.y = .96; bl.v.set(bl.v.x * .4, 0, bl.v.z * .4); } bl.m.scale.setScalar(Math.min(1.4, .5 + bl.life)); });
    this.update3dMix(dt);
    if (this.c && this.station) this.draw(dt);
  },
  update3dMix(dt) {
    const F = this.room.anim.flask, fx = this.fx3d; if (!fx) { F.glow.material.opacity = 0; return; }
    fx.t += dt; const k = fx.kind;
    F.glow.material.color.set(fx.to); F.glow.material.opacity = k === 'glow' ? .6 + .3 * Math.sin(fx.t * 5) : (k === 'rainbow' || k === 'color' || k === 'crystals') ? Math.max(0, .5 - fx.t * .2) : 0;
    F.liquid.position.y = .12 + (k === 'fizz' || k === 'foam' ? Math.sin(fx.t * 30) * .004 : 0);
    if (k === 'boom') F.liquid.visible = false;
    if (k === 'rainbow') { const h = (fx.t * .3) % 1; F.liquid.material.emissive.setHSL(h, .9, .5); F.liquid.material.color.setHSL(h, .9, .6); }
    F.puffs.forEach(p => {
      const emit = (k === 'foam' || k === 'smoke' || k === 'boom' || k === 'fizz') && fx.t < (k === 'boom' ? .3 : 2.2) && p.life <= 0 && Math.random() < dt * 8;
      if (emit) { p.life = .001; p.s.position.set((Math.random() - .5) * .1, .55, (Math.random() - .5) * .1); const sp = k === 'boom' ? 2.5 : .5; p.v.set((Math.random() - .5) * sp, k === 'foam' ? .4 : 1 + Math.random() * (k === 'boom' ? 2 : .6), (Math.random() - .5) * sp); p.s.material.color.set(k === 'foam' || k === 'fizz' ? '#ffffff' : k === 'boom' ? '#3a3430' : fx.to); }
      if (p.life > 0) { p.life += dt; p.s.position.addScaledVector(p.v, dt); if (k === 'foam') { p.v.y -= dt * .4; if (p.s.position.y < .1) p.v.set(0, 0, 0); } p.s.scale.setScalar(k === 'fizz' ? .12 : (k === 'foam' ? .35 : .4 + p.life * .8)); p.s.material.opacity = Math.max(0, (k === 'foam' ? .9 : .7) * (1 - p.life / 2.2)); if (p.life > 2.2) { p.life = 0; p.s.material.opacity = 0; } }
    });
  },
  // ---------- 2D station panels (big, bright, animated) ----------
  draw(dt) {
    const c = this.c, w = 420, h = 420, t = this.t; c.clearRect(0, 0, w, h);
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1d2a24'); bg.addColorStop(1, '#0c120f'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    ({ mix: () => this.drawMix(dt), volcano: () => this.drawVolcano(dt), ooze: () => this.drawOoze(), tesla: () => this.drawTesla(), micro: () => this.drawMicro(dt), tank: () => this.drawTank(dt), reactor: () => this.drawReactor() })[this.station]?.();
  },
  drawMix(dt) {
    const c = this.c, w = 420, h = 420, fx = this.fx; if (fx) fx.t += dt;
    c.fillStyle = '#2a332e'; c.fillRect(0, h * .9, w, h * .1);
    const F = flaskPath(c, w, h);
    c.save(); c.clip();
    let col = fx ? fx.col : null, lvl = 0;
    if (fx) {
      if (fx.kind === 'pour') lvl = Math.min(.35, fx.t * .8);
      else if (fx.kind === 'pour2') lvl = .35 + Math.min(.3, fx.t * .8);
      else { lvl = .65; const k = Math.min(1, fx.t / .8); col = fx.kind === 'boom' ? mixHex(fx.col, '#3a3430', k) : fx.kind === 'rainbow' ? `hsl(${(fx.t * 120) % 360},90%,55%)` : mixHex(fx.col, fx.to, k); }
    }
    if (lvl > 0) {
      const top = F.bot - (F.bot - F.sh) * lvl * 1.15;
      c.fillStyle = col; c.globalAlpha = fx.kind === 'glow' ? .8 + .2 * Math.sin(fx.t * 6) : .9; c.fillRect(0, top, w, h); c.globalAlpha = 1;
      if (fx.kind === 'pour' || fx.kind === 'pour2') { c.fillStyle = col; c.fillRect(F.cx - 6, 0, 12, top); }
      if (fx.kind === 'fizz' || fx.kind === 'foam' || fx.kind === 'glow') { c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 28; i++) { const x = F.cx + Math.sin(i * 7.3 + fx.seed) * F.baseW * .8, y = F.bot - ((fx.t * (60 + (i % 5) * 30) + i * 37) % (F.bot - top)); c.beginPath(); c.arc(x, y, 3 + (i % 4) * 2, 0, 7); c.fill(); } }
      if (fx.kind === 'crystals') { for (let i = 0; i < 14; i++) { const g = Math.min(1, fx.t * .7 - i * .04); if (g <= 0) continue; const x = F.cx - F.baseW * .8 + (i * 53 % (F.baseW * 1.6)), s = 22 * g; c.fillStyle = mixHex(fx.to, '#ffffff', (i % 3) * .25); c.beginPath(); c.moveTo(x, F.bot - s * 2.2); c.lineTo(x + s * .6, F.bot - 4); c.lineTo(x - s * .6, F.bot - 4); c.closePath(); c.fill(); } }
    }
    c.restore();
    flaskPath(c, w, h); c.strokeStyle = 'rgba(230,245,250,.9)'; c.lineWidth = 8; c.stroke();
    if (!fx) return;
    // overflow foam / smoke clouds / glow halo / rainbow / boom cloud above the flask
    if (fx.kind === 'foam') { const k = Math.min(1, fx.t / 1.2); c.fillStyle = mixHex(fx.to, '#ffffff', .55); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, rr = 30 + 24 * k; c.beginPath(); c.arc(F.cx + Math.cos(a) * rr * 1.4 * k, F.top + 10 - Math.abs(Math.sin(a)) * rr * k + (i % 2 ? 0 : (F.sh - F.top) * k * .8), 18 + 14 * k, 0, 7); c.fill(); } }
    if (fx.kind === 'smoke' || fx.kind === 'fizz') { for (let i = 0; i < 9; i++) { const life = (fx.t * .9 + i * .2) % 1.8, x = F.cx + Math.sin(i * 2.1 + fx.t) * 30 * life, y = F.top - life * 110; c.globalAlpha = Math.max(0, .7 - life * .4); c.fillStyle = fx.kind === 'smoke' ? fx.to : '#ffffff'; c.beginPath(); c.arc(x, y, fx.kind === 'smoke' ? 22 + life * 30 : 6, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (fx.kind === 'glow' || fx.kind === 'crystals' || fx.kind === 'color') { const g = c.createRadialGradient(F.cx, F.bot - 70, 10, F.cx, F.bot - 70, 210); g.addColorStop(0, fx.to + '88'); g.addColorStop(1, fx.to + '00'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    if (fx.kind === 'rainbow') { for (let i = 0; i < 6; i++) { c.strokeStyle = ['#e8392c', '#ff8a1c', '#f2c318', '#3cc84a', '#2f7fe8', '#9b4fd8'][i]; c.lineWidth = 12; c.beginPath(); c.arc(F.cx, F.top + 60, 150 - i * 13, Math.PI * 1.05, Math.PI * (1.05 + Math.min(.9, fx.t * .6))); c.stroke(); } }
    if (fx.kind === 'boom') { const k = Math.min(1, fx.t / .3); c.fillStyle = '#4a423c'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; c.globalAlpha = Math.max(0, 1 - fx.t * .35); c.beginPath(); c.arc(F.cx + Math.cos(a) * 90 * k, F.top + 20 + Math.sin(a) * 60 * k, 40 * k + 10, 0, 7); c.fill(); } c.globalAlpha = 1; if (fx.t < .25) { c.fillStyle = 'rgba(255,240,200,.85)'; c.fillRect(0, 0, w, h); } }
  },
  drawVolcano(dt) {
    const c = this.c, w = 420, h = 420, fx = this.fx; if (fx) fx.t += dt;
    c.fillStyle = '#6a5a48'; c.beginPath(); c.moveTo(60, 400); c.lineTo(175, 170); c.lineTo(245, 170); c.lineTo(360, 400); c.closePath(); c.fill();
    c.fillStyle = '#4a3e32'; c.fillRect(170, 160, 80, 18);
    const col = fx ? fx.col : this.vCol;
    c.fillStyle = col; c.globalAlpha = .9; c.beginPath(); c.ellipse(210, 168, 34, 10, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    if (fx && fx.kind === 'volcano') {
      const k = Math.min(1, fx.t / 1.0), foam = mixHex(col, '#ffffff', .5);
      c.fillStyle = foam; c.beginPath(); c.moveTo(178, 170); c.bezierCurveTo(150, 170 - 200 * k, 270, 170 - 200 * k, 242, 170); c.fill();
      for (let i = 0; i < 18; i++) { const a = -Math.PI / 2 + Math.sin(i * 1.7) * 1.1, r = fx.t * (110 + (i % 5) * 40); const x = 210 + Math.cos(a) * r, y = 150 + Math.sin(a) * r + 90 * fx.t * fx.t; if (y > 400) continue; c.beginPath(); c.arc(x, y, 16 + (i % 4) * 5, 0, 7); c.fill(); }
      c.fillRect(60, 400 - Math.min(40, fx.t * 18), 300, 40);
    }
  },
  drawOoze() {
    const c = this.c, oz = this.oozeFill || 0, col = ['#7aff5a', '#5ad8ff', '#ff6ad8', '#ffd84a'][this.oozeHue || 0], t = this.t;
    c.fillStyle = '#3a5a3a'; c.fillRect(40, 90, 150, 270); c.fillStyle = '#2a3e2a'; c.fillRect(55, 110, 120, 60);
    c.save(); c.translate(115, 270); c.rotate(t * (this.crankSpin || 0) * 6 + (this.oozeTurn || 0)); c.strokeStyle = '#c0c4c8'; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); c.fillStyle = '#e8392c'; c.beginPath(); c.arc(50, 0, 16, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#8a8f8a'; c.fillRect(190, 150, 70, 18);
    c.strokeStyle = 'rgba(230,245,250,.9)'; c.lineWidth = 8; c.strokeRect(250, 120, 130, 250);
    const top = 370 - 246 * oz; const g = c.createLinearGradient(0, top, 0, 370); g.addColorStop(0, col); g.addColorStop(1, mixHex(col, '#000000', .3)); c.fillStyle = g; c.fillRect(254, top, 122, 370 - top);
    if (oz > 0) { c.fillStyle = col; c.fillRect(250, 154, 8, top - 154); const gl = c.createRadialGradient(315, top + 40, 10, 315, top + 40, 160); gl.addColorStop(0, col + '77'); gl.addColorStop(1, col + '00'); c.fillStyle = gl; c.fillRect(150, 0, 270, 420); }
    if (this.blobT != null) { this.blobT += 1 / 60; c.fillStyle = col; for (let i = 0; i < 5; i++) { const y = 120 - ((this.blobT * 120 + i * 40) % 140); c.beginPath(); c.arc(270 + i * 24, y, 12 + i % 2 * 6, 0, 7); c.fill(); } }
  },
  drawTesla() {
    const c = this.c, t = this.t, zap = this.zapT != null;
    c.fillStyle = '#3a3e3a'; c.fillRect(150, 360, 120, 40); c.fillStyle = '#c8733a'; c.fillRect(185, 140, 50, 220);
    c.strokeStyle = '#e09050'; c.lineWidth = 4; for (let y = 150; y < 360; y += 12) { c.beginPath(); c.moveTo(185, y); c.lineTo(235, y); c.stroke(); }
    c.fillStyle = '#d0d4d0'; c.beginPath(); c.ellipse(210, 125, 85, 30, 0, 0, 7); c.fill();
    if (zap) {
      c.fillStyle = 'rgba(190,232,255,.18)'; c.fillRect(0, 0, 420, 420);
      for (let k = 0; k < 7; k++) { c.strokeStyle = k % 2 ? '#ffffff' : '#9fdcff'; c.lineWidth = 3 + (k % 3); c.beginPath(); let x = 210, y = 120; c.moveTo(x, y); const a = Math.random() * 6.28; for (let i = 0; i < 9; i++) { x += Math.cos(a) * 22 + (Math.random() - .5) * 30; y += Math.sin(a) * 18 + (Math.random() - .5) * 30; c.lineTo(x, y); } c.stroke(); }
    } else { c.fillStyle = `rgba(255,60,40,${.4 + .3 * Math.sin(t * 4)})`; c.beginPath(); c.arc(340, 300, 26, 0, 7); c.fill(); }
  },
  drawMicro(dt) {
    const c = this.c, t = this.t;
    c.save(); c.beginPath(); c.arc(210, 210, 195, 0, 7); c.clip();
    const g = c.createRadialGradient(210, 210, 20, 210, 210, 200); g.addColorStop(0, '#f8f4d8'); g.addColorStop(1, '#c8d8a0'); c.fillStyle = g; c.fillRect(0, 0, 420, 420);
    for (const m of this.germs || []) {
      if (m.cured) { m.cured += dt; const k = Math.min(1, m.cured * 1.5); c.globalAlpha = 1 - k; c.fillStyle = '#ffd84a'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; c.beginPath(); c.arc(m.x + Math.cos(a) * 50 * k, m.y + Math.sin(a) * 50 * k, 6, 0, 7); c.fill(); } c.globalAlpha = 1; continue; }
      const x = m.x + Math.sin(t * 1.3 + m.ph) * 8, y = m.y + Math.cos(t * 1.1 + m.ph) * 8;
      c.fillStyle = m.col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, r = m.r * (1 + .15 * Math.sin(a * 4 + t * 4 + m.ph)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill();
      c.strokeStyle = m.col; c.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + t; c.beginPath(); c.moveTo(x + Math.cos(a) * m.r, y + Math.sin(a) * m.r); c.lineTo(x + Math.cos(a) * (m.r + 12), y + Math.sin(a) * (m.r + 12)); c.stroke(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 9, y - 6, 8, 0, 7); c.arc(x + 9, y - 6, 8, 0, 7); c.fill(); c.fillStyle = '#161616'; c.beginPath(); c.arc(x - 9, y - 5, 4, 0, 7); c.arc(x + 9, y - 5, 4, 0, 7); c.fill();
      c.strokeStyle = '#161616'; c.lineWidth = 3; c.beginPath(); c.arc(x, y + 10, 8, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); // grumpy little frown
    }
    c.restore(); c.strokeStyle = '#161616'; c.lineWidth = 14; c.beginPath(); c.arc(210, 210, 198, 0, 7); c.stroke();
  },
  drawTank(dt) {
    const c = this.c, t = this.t; if (this.tankT > -1) this.tankT += dt;
    const g = c.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, '#5aff9a'); g.addColorStop(1, '#1a8a4a'); c.fillStyle = g; c.fillRect(80, 30, 260, 360);
    const bob = Math.sin(t * .8) * 8, wave = this.tankT > 0 && this.tankT < 2.6 ? Math.sin(this.tankT * 10) : null, x = 210, y = 200 + bob;
    c.fillStyle = '#7a8a6a'; c.fillRect(x - 40, y, 80, 120); c.fillRect(x - 35, y + 120, 28, 70); c.fillRect(x + 7, y + 120, 28, 70);
    c.fillRect(x - 62, y + 5, 22, 90);
    c.save(); c.translate(x + 50, y + 10); c.rotate(wave != null ? -2.4 + wave * .3 : .1); c.fillRect(-11, 0, 22, 90); c.restore();
    c.fillStyle = '#9aac88'; c.beginPath(); c.arc(x, y - 30, 38, 0, 7); c.fill();
    c.strokeStyle = '#161616'; c.lineWidth = 4;
    if (wave != null) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 14, y - 36, 8, 0, 7); c.arc(x + 14, y - 36, 8, 0, 7); c.fill(); c.fillStyle = '#161616'; c.beginPath(); c.arc(x - 14, y - 35, 4, 0, 7); c.arc(x + 14, y - 35, 4, 0, 7); c.fill(); c.beginPath(); c.arc(x, y - 22, 10, .2, Math.PI - .2); c.stroke(); }
    else { c.beginPath(); c.moveTo(x - 22, y - 36); c.lineTo(x - 6, y - 36); c.moveTo(x + 6, y - 36); c.lineTo(x + 22, y - 36); c.stroke(); c.font = 'bold 34px sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText('z', x + 44, y - 70 - (t * 20 % 30)); c.fillText('z', x + 64, y - 100 - (t * 20 % 30)); }
    c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(100 + (i * 47 % 230), 390 - ((t * 40 + i * 61) % 360), 5, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(230,245,250,.85)'; c.lineWidth = 10; c.strokeRect(80, 30, 260, 360);
  },
  drawReactor() {
    const c = this.c, t = this.t, heat = this.heat(), col = mixHex('#3ab8ff', '#ff4a1a', heat);
    const g = c.createRadialGradient(210, 210, 20, 210, 210, 200); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.globalAlpha = .6 + .3 * Math.sin(t * (2 + heat * 6)); c.fillRect(0, 0, 420, 420); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(230,245,250,.9)'; c.lineWidth = 8; c.strokeRect(150, 40, 120, 340); c.fillStyle = col; c.fillRect(185, 60, 50, 300);
    c.fillStyle = '#161616'; c.fillRect(30, 380, 360, 30); c.fillStyle = col; c.fillRect(34, 384, 352 * heat, 22);
    if (this.rDone) { c.fillStyle = '#3cc84a'; c.beginPath(); c.arc(330, 90, 50, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.moveTo(305, 90); c.lineTo(325, 110); c.lineTo(358, 72); c.stroke(); }
  },
};
export default BunkerLab;
