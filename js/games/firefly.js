// FIREFLY MEADOW (working): the sun goes down over a quiet meadow with rusty radiation signs, a glass jar on a rock,
// and glowing fireflies come out. Kids who can't read just tap a glowing light (big forgiving hit area) or walk up
// and press the net button. George counts each catch; then kids count, add, or take away with pictures and 3 big number buttons.
// fill the jar -> celebration, stars, and the fireflies are let go (kid-safe ending). Never a fail state.
import * as THREE from 'three';
import { beacon } from './marker.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
import { picto } from '../icons.js';
import { HINT_T, threeAround, praise } from './easy.js';

const pos = { x: -80, z: 80 };
const QUESTIONS = 3, LIVE = 9, MAX_N = 10;
function planAsk(skill, jar) {
  if (jar === 0) {
    const n = skill <= 0 ? 3 : skill === 1 ? 4 : 5;
    return { kind: 'count', need: n, answer: n, line: 'ff_ask_count' };
  }
  if (skill <= 0) {
    const line = 'ff_ask_' + jar + 'plus1';
    return { kind: 'add', need: 1, left: jar, right: 1, answer: jar + 1, line };
  }
  if (skill === 1 && jar + 2 <= MAX_N) {
    return { kind: 'add', need: 2, left: jar, right: 2, answer: jar + 2, line: 'ff_ask_' + jar + 'plus2' };
  }
  if (skill >= 2 && jar >= 4) {
    return { kind: 'sub', need: 0, left: jar, right: 1, answer: jar - 1, line: 'ff_ask_' + jar + 'minus1' };
  }
  return { kind: 'add', need: 1, left: jar, right: 1, answer: jar + 1, line: 'ff_ask_' + jar + 'plus1' };
}
const JAR = { x: -83.2, z: 77.4 };
const DUSK = new THREE.Color(.36, .24, .17);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function glowTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(250,255,200,1)'); gr.addColorStop(.14, 'rgba(225,255,90,.95)'); gr.addColorStop(.4, 'rgba(170,235,40,.32)'); gr.addColorStop(1, 'rgba(170,230,40,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
}
function ringTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.strokeStyle = 'rgba(255,255,200,.95)'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); return new THREE.CanvasTexture(cv);
}
// rusty yellow radiation sign (concept a79d)
function signTex(seed) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#d9b42a'; c.fillRect(0, 0, 256, 256); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.strokeStyle = '#1b1a14'; c.lineWidth = 10; c.strokeRect(12, 12, 232, 232);
  picto(c, 'trefoil', 128, 128, 165, '#1b1a14');
  for (let i = 0; i < 40; i++) { const x = R() * 256, y = R() * 256, r = 4 + R() * 26, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(110,52,18,${.45 + R() * .4})`); g.addColorStop(1, 'rgba(110,52,18,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${R() < .5 ? '255,240,200' : '40,25,10'},${R() * .25})`; c.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3); }
  for (let i = 0; i < 6; i++) { c.strokeStyle = `rgba(90,40,15,${.3 + R() * .3})`; c.lineWidth = 2 + R() * 3; const x = R() * 256, y = R() * 120; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 10, y + 60 + R() * 120); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function netMesh() { // butterfly net: wooden handle, steel hoop, white mesh bag
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.014, .016, .8, 8), M.paint(0x7a5634, .7)); handle.position.y = .4; g.add(handle);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(.16, .009, 6, 24), M.metal(0x9a9a92, .4)); hoop.position.y = .96; g.add(hoop);
  const bag = new THREE.Mesh(new THREE.ConeGeometry(.155, .32, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: .55, side: THREE.DoubleSide, roughness: 1, depthWrite: false }));
  bag.rotation.x = Math.PI / 2; bag.position.set(0, .96, -.16); g.add(bag);
  return g;
}
function jarSVG() {
  const dots = [[30, 70], [46, 76], [62, 70], [36, 56], [54, 58], [44, 44], [30, 40], [60, 42], [38, 28], [54, 28]];
  return `<svg viewBox="0 0 92 112" class="ff-jar"><rect x="20" y="3" width="52" height="13" rx="4" fill="#9a958a" stroke="#4d4a43" stroke-width="3"/>
  <path d="M18 18 h56 q8 0 8 10 v66 q0 13 -13 13 h-46 q-13 0 -13 -13 v-66 q0 -10 8 -10z" fill="rgba(200,230,230,.18)" stroke="rgba(235,250,250,.85)" stroke-width="4"/>
  <path d="M22 30 q-3 30 0 62" stroke="rgba(255,255,255,.5)" stroke-width="4" fill="none" stroke-linecap="round"/>
  ${dots.map(([x, y], i) => `<circle class="d" data-i="${i}" cx="${x}" cy="${y + 12}" r="6"/>`).join('')}</svg>`;
}

export default {
  id: 'firefly', icon: 'firefly', color: '#f6e45a', pos, narr: 'game_firefly', radius: 3.6,
  build(ctx) {
    const { scene } = ctx; this.ctx = ctx; this.tex = glowTex(); this.dusk = 0;
    this.marker = beacon(scene, pos.x, pos.z, 'firefly', this.color);
    // ambient fireflies always drifting over the meadow
    const N = 60, geo = new THREE.BufferGeometry(), p = new Float32Array(N * 3); this.amb = { geo, p, seeds: [] };
    for (let i = 0; i < N; i++) this.amb.seeds.push([Math.random() * 10, (Math.random() - .5) * 22, (Math.random() - .5) * 22, .4 + Math.random() * 1.6]);
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.amb.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .3, map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    this.amb.pts.frustumCulled = false; scene.add(this.amb.pts);
    // rock + glass jar (fills up with light as you catch)
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(.75, 2), M.concrete(0x6e6a62));
    const rp = rock.geometry.attributes.position; for (let i = 0; i < rp.count; i++) { const k = 1 + .14 * Math.sin(rp.getX(i) * 7.3 + rp.getZ(i) * 5.1) + .08 * Math.cos(rp.getY(i) * 9); rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k); }
    rock.geometry.computeVertexNormals(); rock.scale.set(1.25, .55, 1); const ry = heightAt(JAR.x, JAR.z); rock.position.set(JAR.x, ry + .12, JAR.z); rock.castShadow = rock.receiveShadow = true; scene.add(rock);
    world.addBox(JAR.x, JAR.z, .85, .7);
    const jar = this.jar = new THREE.Group(); jar.position.set(JAR.x + .1, ry + .5, JAR.z); scene.add(jar);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .34, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8eeee, transparent: true, opacity: .28, roughness: .08, metalness: 0, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = .17; jar.add(glass);
    const base = new THREE.Mesh(new THREE.CircleGeometry(.15, 20), glass.material); base.rotation.x = -Math.PI / 2; base.position.y = .002; jar.add(base);
    this.lid = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .05, 20), M.metal(0x8f8a7e, .5)); this.lid.position.y = .36; jar.add(this.lid);
    this.jarGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: 0xddff88, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); this.jarGlow.scale.setScalar(.9); this.jarGlow.position.y = .17; jar.add(this.jarGlow);
    this.jarBugs = []; for (let i = 0; i < MAX_N; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.07); s.visible = false; s.userData.ph = Math.random() * 7; jar.add(s); this.jarBugs.push(s); }
    this.restNet = netMesh(); this.restNet.position.set(JAR.x - .55, ry + .02, JAR.z + .75); this.restNet.rotation.set(-.25, .4, .35); scene.add(this.restNet);
    // rusty radiation signs around the meadow
    [[-87, 84, .6, 11], [-76.5, 72.5, -.4, 23], [-90, 73, 1.2, 37], [-72, 82, -1.1, 51]].forEach(([x, z, r, seed], i) => {
      const g = new THREE.Group(), y = heightAt(x, z); g.position.set(x, y, z); g.rotation.set((i % 2 ? .06 : -.08), r, (i % 2 ? -.1 : .07)); scene.add(g);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, 1.6, 6), M.rust(0x8a7a66)); post.position.y = .8; g.add(post);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .02), [M.rust(0x9a8a70), M.rust(0x9a8a70), M.rust(0x9a8a70), M.rust(0x9a8a70), new THREE.MeshStandardMaterial({ map: signTex(seed), roughness: .8, metalness: .2 }), M.rust(0x9a8a70)]);
      plate.position.set(0, 1.45, .045); plate.rotation.z = (i % 2 ? .08 : -.12); plate.castShadow = true; g.add(plate);
      world.addBox(x, z, .15, .15);
    });
    // game fireflies: individual glowing sprites (cheap) + a hint ring
    this.bugs = []; for (let i = 0; i < LIVE; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; scene.add(s); this.bugs.push({ s, t: new THREE.Vector3(), ph: Math.random() * 7, rate: 1.4 + Math.random(), alive: false }); }
    this.ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), transparent: true, depthWrite: false, opacity: .9 })); this.ring.visible = false; scene.add(this.ring);
    // HUD: the jar picture fills dot by dot (no reading needed)
    const ov = this.ov = document.createElement('div'); ov.id = 'ffov'; ov.innerHTML = `<div class="ff-box">${jarSVG()}<b class="ff-n">0</b></div>`; document.body.appendChild(ov);
    const num = this.numov = document.createElement('div'); num.id = 'ffnum';
    num.innerHTML = `<div class="ff-q"><div class="ff-pics"></div><div class="ff-nums"></div></div>`;
    document.body.appendChild(num);
    num.addEventListener('pointerdown', e => e.stopPropagation());
    num.querySelector('.ff-nums').addEventListener('pointerdown', e => { const b = e.target.closest('.nb'); if (!b) return; e.preventDefault(); e.stopPropagation(); this.answer(+b.dataset.n); });
    this.dots = [...ov.querySelectorAll('.d')]; this.nEl = ov.querySelector('.ff-n');
  },
  start(ctx) {
    this.active = true; this.count = 0; this.burst = 0; this.q = 0; this.want = 0; this.idle = 0; this.misses = 0; this.askMiss = 0; this.state = 'intro'; this.token = (this.token || 0) + 1; this.hinted = null; this.swing = 0; this.skill = ctx.points.has('firefly_win') ? 1 : 0; this.cur = planAsk(this.skill, 0);
    this.marker.visible = false; this.ov.classList.add('on'); this.numov.classList.remove('on'); this.numov.querySelectorAll('.nb').forEach(b => b.classList.remove('hint', 'nope', 'lit')); this.dots.forEach(d => d.classList.remove('on')); this.nEl.textContent = '0'; this.jarBugs.forEach(s => s.visible = false); this.lid.position.y = .36; this.lid.rotation.z = 0;
    ctx.ui.clearAction(); ctx.ui.setExit(() => this.stop(ctx, true));
    ctx.ui.setAction({ icon: 'net', color: '#f6e45a', onTap: () => this.netSwing() });
    ctx.controls.onTap = (x, y) => this.tap(x, y);
    this.plays = (this.plays || 0) + 1;
    ctx.Narrator.play(this.plays > 1 || ctx.points.has('firefly_win') ? 'ff_again' : 'ff_intro', { prio: 5 });
    // net in the explorer's right hand
    const rig = ctx.hero.fig.rig, J = rig.J.wrR; this.handNet = netMesh(); this.handNet.rotation.set(1.05, 0, .5); this.handNet.position.set(J.x, J.y - .02, J.z + .02); rig.attach('wrR', this.handNet); this.restNet.visible = false;
    const tk = this.token; this.bugs.forEach((b, i) => setTimeout(() => this.active && tk === this.token && b.alive === false && this.spawn(b, true), 600 + i * 260));
    this.flow(this.token);
    return true;
  },
  async flow(tok) { await sleep(500); const t0 = performance.now(); while (this.ctx.Narrator.busy() && performance.now() - t0 < 14000) { await sleep(150); if (tok !== this.token) return; } if (tok === this.token) { this.state = 'play'; this.idle = 0; } },
  fwd() { const y = this.ctx.controls.yaw; return { x: -Math.sin(y), z: -Math.cos(y) }; },
  spawn(b, near) {
    const h = this.ctx.hero.pos, f = this.fwd(), a = Math.atan2(f.x, f.z) + (Math.random() - .5) * 1.9, d = near ? 2.5 + Math.random() * 4.5 : 5 + Math.random() * 4;
    const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; b.s.position.set(x, heightAt(x, z) + .6 + Math.random() * 1.3, z);
    b.alive = true; b.s.visible = true; b.fade = 0; b.retarget = 0; b.hint = false; this.pickTarget(b);
  },
  pickTarget(b) {
    const h = this.ctx.hero.pos, f = this.fwd(), a = Math.atan2(f.x, f.z) + (Math.random() - .5) * 2.2, d = 2 + Math.random() * 6.5;
    const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; b.t.set(x, heightAt(x, z) + .5 + Math.random() * 1.5, z); b.retarget = 2.5 + Math.random() * 3; b.speed = .55 + Math.random() * .5;
  },
  screen(v) { const p = v.clone().project(this.ctx.camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, front: p.z < 1 }; },
  // tap anywhere near a glowing firefly on screen catches it (big forgiving radius)
  tap(x, y) {
    if (!this.active || this.state !== 'play') return;
    const R = Math.max(72, Math.min(innerWidth, innerHeight) * .16), cam = this.ctx.camera.position; let best = null, bd = R;
    for (const b of this.bugs) { if (!b.alive || b.fade < .5 || b.s.position.distanceTo(cam) > 16) continue; const s = this.screen(b.s.position); if (!s.front) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = b; } }
    this.swing = 1; this.ctx.Sfx.burst({ dur: .18, f: 1600, q: 1.2, g: .18 });
    if (best) return this.catch(best, x, y);
    this.miss();
  },
  netSwing() { // walk close + press the net button
    if (!this.active || this.state !== 'play') return;
    this.swing = 1; this.ctx.Sfx.burst({ dur: .18, f: 1600, q: 1.2, g: .18 });
    const h = this.ctx.hero.pos; let best = null, bd = 3.4;
    for (const b of this.bugs) { if (!b.alive || b.fade < .5) continue; const d = Math.hypot(b.s.position.x - h.x, b.s.position.z - h.z); if (d < bd) { bd = d; best = b; } }
    if (best) { const s = this.screen(best.s.position); return this.catch(best, s.front ? s.x : innerWidth / 2, s.front ? s.y : innerHeight / 2); }
    this.miss();
  },
  miss() { this.misses++; if (this.misses >= 3) { this.misses = 0; this.ctx.Narrator.play('ff_miss', { prio: 4 }); this.callOne(); } },
  catch(b, sx, sy) {
    const ctx = this.ctx; b.alive = false; b.s.visible = false; if (this.hinted === b) { this.hinted = null; this.ring.visible = false; }
    this.misses = 0; this.idle = 0; this.count++; const n = this.count;
    // little light flies into the jar picture
    const fly = document.createElement('i'); fly.className = 'ff-fly'; fly.style.left = sx + 'px'; fly.style.top = sy + 'px'; document.body.appendChild(fly);
    const r = this.dots[n - 1].getBoundingClientRect(); requestAnimationFrame(() => requestAnimationFrame(() => { fly.style.transform = `translate(${r.left + r.width / 2 - sx}px,${r.top + r.height / 2 - sy}px) scale(.5)`; }));
    setTimeout(() => { fly.remove(); this.dots[n - 1].classList.add('on'); this.nEl.textContent = n; this.ov.classList.remove('bump'); void this.ov.offsetWidth; this.ov.classList.add('bump'); }, 560);
    this.jarBugs[n - 1].visible = true;
    ctx.Sfx.tone(523 * Math.pow(2, (n - 1) / 7 * 1.0), .35, { g: .16, type: 'triangle' }); ctx.Sfx.tone(1568, .25, { g: .05, at: .08 });
    ctx.points.add('firefly_' + n, 2, null, { icon: 'firefly', color: '#f6e45a' });
    this.burst++; ctx.Narrator.play('ff_n' + this.burst, { prio: 5 });
    const need = this.cur.need;
    if (need > 0 && this.burst >= need) {
      this.state = 'wait';
      const tok = this.token;
      setTimeout(() => { if (this.active && tok === this.token) this.askQ(); }, 900);
    }
    setTimeout(() => { if (this.active && this.state === 'play' && !b.alive) this.spawn(b, Math.random() < .6); }, 1400 + Math.random() * 900);
  },
  dealNums(answer) {
    const max = Math.max(5, Math.min(MAX_N, answer + 3));
    const opts = threeAround(answer, 1, max);
    this.numov.querySelector('.ff-nums').innerHTML = opts.map(n => `<button class="nb" data-n="${n}" aria-label="${n}"><b>${n}</b><i>${'•'.repeat(n)}</i></button>`).join('');
  },
  hintAnswer() {
    const btn = this.numov.querySelector(`.nb[data-n="${this.want}"]`);
    if (btn) { btn.classList.add('hint'); setTimeout(() => btn.classList.remove('hint'), 2800); }
  },
  paintPics(q) {
    const pics = this.numov.querySelector('.ff-pics'); pics.innerHTML = '';
    const total = q.kind === 'count' ? q.answer : (q.left + q.right);
    pics.classList.toggle('many', total >= 7);
    const bug = (gone) => { const s = document.createElement('b'); s.className = 'ff-pic' + (gone ? ' gone' : ''); pics.appendChild(s); };
    if (q.kind === 'add') {
      for (let i = 0; i < q.left; i++) bug();
      const plus = document.createElement('em'); plus.textContent = '+'; pics.appendChild(plus);
      for (let i = 0; i < q.right; i++) bug();
    } else if (q.kind === 'sub') {
      for (let i = 0; i < q.left; i++) bug(i === q.left - 1);
      const minus = document.createElement('em'); minus.textContent = '−'; pics.appendChild(minus);
      const one = document.createElement('b'); one.className = 'ff-pic gone'; pics.appendChild(one);
    } else {
      for (let i = 0; i < q.answer; i++) bug();
    }
  },
  askQ() {
    const q = this.cur; this.state = 'ask'; this.want = q.answer; this.askMiss = 0; this.idle = performance.now();
    this.paintPics(q); this.dealNums(q.answer); this.numov.classList.add('on');
    this.ctx.Narrator.play(q.line, { prio: 5 });
  },
  escapeThenAsk() {
    const tok = this.token, n = this.count;
    if (n > 0) {
      const dot = this.dots[n - 1]; if (dot) dot.classList.remove('on');
      const bug = this.jarBugs[n - 1]; if (bug) bug.visible = false;
      this.count--; this.nEl.textContent = this.count; this.ctx.Sfx.pop();
    }
    this.state = 'wait';
    setTimeout(() => { if (this.active && tok === this.token) this.askQ(); }, 700);
  },
  goPlay() {
    this.burst = 0; this.cur = planAsk(this.skill, this.count); this.numov.classList.remove('on');
    if (this.cur.kind === 'sub' && this.cur.need === 0) { this.escapeThenAsk(); return; }
    this.state = 'play'; this.idle = performance.now();
  },
  answer(n) {
    if (!this.active || this.state !== 'ask') return;
    const ctx = this.ctx, el = this.numov.querySelector(`.nb[data-n="${n}"]`);
    this.idle = performance.now(); ctx.Sfx.click();
    if (el) { el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 280); }
    if (n !== this.want) {
      this.askMiss++; ctx.Sfx.tone(180, .3, { g: .12, type: 'sine', slide: .7 });
      if (el) { el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 500); }
      ctx.Narrator.play('ff_oops', { prio: 5 });
      if (this.askMiss >= 2) this.hintAnswer();
      return;
    }
    this.state = 'done'; ctx.Sfx.chime(); ctx.Narrator.play(praise(this.q), { prio: 5 });
    ctx.points.add('firefly_q' + (this.q + 1), 5, null, { icon: 'firefly', color: '#f6e45a' });
    if (this.askMiss >= 2) this.skill = Math.max(0, this.skill - 1); else if (this.askMiss === 0) this.skill = Math.min(2, this.skill + 1);
    this.q++; this.burst = 0; this.numov.classList.remove('on');
    if (this.q >= QUESTIONS) return this.win(this.token);
    const tok = this.token;
    setTimeout(() => { if (this.active && tok === this.token) this.goPlay(); }, 900);
  },
  callOne() { // hint: the nearest firefly floats right in front of the explorer and gets a ring
    const live = this.bugs.filter(b => b.alive); if (!live.length) return; const h = this.ctx.hero.pos, f = this.fwd();
    const tx = h.x + f.x * 2.4, tz = h.z + f.z * 2.4; live.sort((a, b) => a.s.position.distanceToSquared(new THREE.Vector3(tx, h.y + 1.3, tz)) - b.s.position.distanceToSquared(new THREE.Vector3(tx, h.y + 1.3, tz)));
    const b = live[0]; b.hint = true; b.t.set(tx, heightAt(tx, tz) + 1.25, tz); b.retarget = 9; b.speed = 2.2; this.hinted = b; this.ring.visible = true;
  },
  async win(tok) {
    const ctx = this.ctx; this.state = 'win'; this.numov.classList.remove('on'); ctx.ui.clearAction();
    const first = ctx.points.add('firefly_win', 20, null, { icon: 'firefly', color: '#f6e45a' });
    if (!first) ctx.points.add('firefly_win_' + Date.now(), 5, null, { icon: 'firefly', color: '#f6e45a' });
    ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write(); if (ctx.ranks) ctx.ranks.mission('firefly');
    await sleep(700); if (tok !== this.token) return;
    { const t0 = performance.now(); while (ctx.Narrator.busy() && performance.now() - t0 < 4000) { await sleep(120); if (tok !== this.token) return; } } ctx.Narrator.play('ff_win', { prio: 6 }); ctx.Sfx.win(); ctx.ui.celebrate();
    this.bugs.forEach(b => { b.alive = false; b.s.visible = false; }); this.ring.visible = false;
    await sleep(4200); if (tok !== this.token) return;
    // open the lid and let them go: they spiral up out of the jar
    this.release = 0.001; ctx.Sfx.pop(); ctx.Sfx.chime();
    await sleep(5200); if (tok !== this.token) return;
    this.stop(ctx, false);
  },
  stop(ctx, early) {
    if (!this.active) return; this.active = false; this.token++; this.state = 'off';
    this.ov.classList.remove('on'); this.numov.classList.remove('on'); this.marker.visible = true; ctx.ui.setExit(null); ctx.ui.clearAction(); ctx.controls.onTap = null;
    this.bugs.forEach(b => { b.alive = false; b.s.visible = false; }); this.ring.visible = false; this.hinted = null;
    if (this.handNet) { this.handNet.parent && this.handNet.parent.remove(this.handNet); this.handNet = null; } this.restNet.visible = true;
    if (early) ctx.Narrator.play('ff_bye', { prio: 6 });
    ctx.gameEnded(this);
  },
  update(dt, ctx) {
    this.marker.update(dt); const t = (this.t = (this.t || 0) + dt);
    // dusk while playing (applied after the world's own lighting each frame)
    const now = performance.now(), rdt = Math.min(.5, (now - (this.lastNow || now)) / 1000); this.lastNow = now; // wall clock so slow frames don't stretch it
    this.dusk += ((this.active && ctx.realm === 'world' ? 1 : 0) - this.dusk) * (1 - Math.exp(-rdt * .9));
    if (this.dusk > .002 && ctx.realm === 'world') { const d = this.dusk, L = ctx.light, S = ctx.scene; L.sun.intensity *= 1 - .7 * d; this.sunCol = this.sunCol || L.sun.color.clone(); L.sun.color.copy(this.sunCol).multiply(new THREE.Color(1, 1 - .25 * d, 1 - .45 * d)); L.hemi.intensity *= 1 - .55 * d; S.backgroundIntensity *= 1 - .72 * d; S.environmentIntensity *= 1 - .55 * d; S.fog.color.lerp(DUSK, .78 * d); const gm = ctx.grass && ctx.grass.tiles[0] && ctx.grass.tiles[0].im.material; if (gm) { gm.color.setRGB(1 - .38 * d, 1 - .42 * d, 1 - .46 * d); this.grassM = gm; } if (Math.random() < dt * 1.4 * d) for (let k = 0; k < 3; k++) ctx.Sfx.burst({ dur: .03, f: 4300 + Math.random() * 300, q: 9, g: .05 * d, at: k * .07 }); }
    else if (this.sunCol) { ctx.light.sun.color.copy(this.sunCol); this.sunCol = null; if (this.grassM) this.grassM.color.setRGB(1, 1, 1); }
    // ambient meadow fireflies
    if (Math.hypot(ctx.hero.pos.x - pos.x, ctx.hero.pos.z - pos.z) < 70 || this.active) {
      const A = this.amb; A.seeds.forEach(([ph, ox, oz, hy], i) => { const x = pos.x + ox + Math.sin(t * .4 + ph) * 1.5, z = pos.z + oz + Math.cos(t * .33 + ph * 1.3) * 1.5; A.p.set([x, heightAt(x, z) + hy + Math.sin(t * 1.3 + ph) * .3, z], i * 3); });
      A.geo.attributes.position.needsUpdate = true; A.pts.material.opacity = (.55 + .35 * Math.sin(t * 3)) * (1 + this.dusk * .4); A.pts.material.size = .3 + this.dusk * .12;
    }
    // jar: caught fireflies buzz inside; glow grows with the count
    const caught = this.jarBugs.filter(s => s.visible).length; this.jarGlow.material.opacity += ((this.release ? 0 : caught / MAX_N * .9) - this.jarGlow.material.opacity) * (1 - Math.exp(-dt * 3));
    this.jarBugs.forEach((s, i) => { if (!s.visible) return; const ph = s.userData.ph + t * (1.2 + i * .1);
      if (this.release) { const k = this.release, a = ph * 1.5 + i; s.position.set(Math.cos(a) * (.1 + k * 2.5), .2 + k * (3 + i * .35), Math.sin(a) * (.1 + k * 2.5)); s.scale.setScalar(.07 + k * .25); s.material.opacity = 1 - Math.max(0, k - .6) * 2.4; }
      else { s.position.set(Math.cos(ph) * .08, .08 + (Math.sin(ph * 1.7) * .5 + .5) * .2, Math.sin(ph) * .08); s.material.opacity = .6 + .4 * Math.sin(ph * 3); } });
    if (this.release) { this.release = Math.min(1, this.release + dt * .22); this.lid.position.y = .36 + Math.min(1, this.release * 5) * .12; this.lid.rotation.z = Math.min(1, this.release * 5) * .9; if (this.release >= 1) { this.release = 0; this.jarBugs.forEach(s => { s.visible = false; s.material.opacity = 1; }); this.lid.position.y = .36; this.lid.rotation.z = 0; } }
    if (!this.active) return;
    if (ctx.realm !== 'world' || Math.hypot(ctx.hero.pos.x - pos.x, ctx.hero.pos.z - pos.z) > 30) return this.stop(ctx, true);
    // the net is held forward; a quick swing on each catch try
    this.swing = Math.max(0, this.swing - dt * 3.2); const B = ctx.hero.fig.rig.bones, sw = Math.sin(this.swing * Math.PI);
    B.shR.rotation.x += -.45 - sw * 1.1; B.shR.rotation.z += sw * .35; B.elR.rotation.x += -.35 + sw * .2;
    // live fireflies wander near the explorer, blink, and softly 'tink' when they light up
    const cam = ctx.camera.position; let tinked = false;
    for (const b of this.bugs) {
      if (!b.alive) continue; b.fade = Math.min(1, b.fade + dt * 1.5); b.retarget -= dt;
      const p = b.s.position, d = b.t.clone().sub(p), L = d.length(); if (L < .3 || b.retarget < 0) { if (b.hint) { b.retarget = 4; } else this.pickTarget(b); }
      else p.addScaledVector(d, Math.min(1, b.speed * dt / L));
      p.y += Math.sin(t * 2.3 + b.ph) * dt * .25; p.x += Math.sin(t * 1.7 + b.ph * 2) * dt * .2;
      const h = ctx.hero.pos; if (Math.hypot(p.x - h.x, p.z - h.z) > 14) this.spawn(b, true);
      const bl = Math.sin(t * b.rate + b.ph), bright = b.hint ? 1 : Math.max(.45, bl);
      if (bl > .97 && !b.lit) { b.lit = true; if (!tinked && p.distanceTo(cam) < 10 && Math.random() < .5) { tinked = true; ctx.Sfx.tone(1500 + Math.random() * 500, .12, { g: .02 }); } } else if (bl < .8) b.lit = false;
      b.s.scale.setScalar((.38 + bright * .32 + (b.hint ? .25 + .1 * Math.sin(t * 8) : 0)) * b.fade); b.s.material.opacity = (.55 + bright * .45) * b.fade;
    }
    if (this.hinted) { this.ring.position.copy(this.hinted.s.position); this.ring.scale.setScalar(.9 + .25 * Math.sin(t * 6)); this.ring.material.opacity = .6 + .3 * Math.sin(t * 6); }
    if (this.state === 'play') { const now = performance.now(); if (!this.idle) this.idle = now; if (now - this.idle > HINT_T * 1000 && !ctx.Narrator.busy()) { this.idle = now; ctx.Narrator.play('ff_hint', { prio: 4 }); this.callOne(); } }
    if (this.state === 'ask') { const now = performance.now(); if (!this.idle) this.idle = now; if (now - this.idle > HINT_T * 1000 && !ctx.Narrator.busy()) { this.idle = now; ctx.Narrator.play(this.cur.line, { prio: 4 }); this.hintAnswer(); } }
  },
};
