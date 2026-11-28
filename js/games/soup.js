// FEEL-BETTER SOUP (working): at the medic tent, a Level A medic is cooking get-well soup (concept 05b5).
// Kids who can't read watch a big picture of a vegetable, then tap the matching picture to drop it in the pot.
// 5 vegetables, then a stir with a big spoon. Mistakes are gentle ("look at the picture"). The patient on the
// cot feels better at the end. Points go into the star counter; the first win counts as a rank mission.
import * as THREE from 'three';
import { beacon } from './marker.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { prop } from '../build.js';

const pos = { x: -15.5, z: 87.5 }, mapAt = { mx: -38, mz: 92 };
const VEG = [
  { id: 'carrot', col: '#e89020', hex: 0xe89020 },
  { id: 'tomato', col: '#d8392c', hex: 0xd8392c },
  { id: 'cabbage', col: '#5fb84a', hex: 0x5fb84a },
  { id: 'onion', col: '#8a4aad', hex: 0x8a4aad },
  { id: 'potato', col: '#c9a06a', hex: 0xc9a06a },
  { id: 'greens', col: '#2f8a3a', hex: 0x2f8a3a },
];
const ROUNDS = 5, sleep = ms => new Promise(r => setTimeout(r, ms));

function woodURL() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#8a6a42'); g.addColorStop(.5, '#6e5334'); g.addColorStop(1, '#5a4329'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 28; i++) { c.strokeStyle = `rgba(40,24,10,${.08 + R() * .12})`; c.lineWidth = 2 + R() * 4; const y = R() * 512; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(180, y + (R() - .5) * 16, 340, y + (R() - .5) * 16, 512, y); c.stroke(); }
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${R() < .5 ? '255,220,160' : '20,10,0'},${R() * .08})`; c.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); }
  return cv.toDataURL('image/jpeg', .85);
}
function vegMesh(id) {
  const g = new THREE.Group();
  if (id === 'carrot') {
    const b = new THREE.Mesh(new THREE.ConeGeometry(.06, .28, 10), M.paint(0xe89020, .55)); b.rotation.x = Math.PI; b.position.y = .14; g.add(b);
    for (const a of [-.4, 0, .4]) { const l = new THREE.Mesh(new THREE.ConeGeometry(.02, .12, 6), M.paint(0x3fa84a, .6)); l.position.y = .32; l.rotation.z = a; g.add(l); }
  } else if (id === 'tomato') {
    const t = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), M.paint(0xd8392c, .45)); t.position.y = .09; g.add(t);
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(.025, .06, 6), M.paint(0x3fa84a, .6)); leaf.position.y = .18; g.add(leaf);
  } else if (id === 'cabbage') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 10), M.paint(0x5fb84a, .7)); c.position.y = .11; c.scale.set(1.1, .9, 1.1); g.add(c);
  } else if (id === 'onion') {
    const o = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), M.paint(0x8a4aad, .5)); o.scale.set(1, 1.15, 1); o.position.y = .1; g.add(o);
    const t = new THREE.Mesh(new THREE.ConeGeometry(.015, .08, 6), M.paint(0x3fa84a, .6)); t.position.y = .22; g.add(t);
  } else if (id === 'potato') {
    const p = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), M.paint(0xc9a06a, .75)); p.scale.set(1.3, .8, 1); p.position.y = .07; g.add(p);
  } else {
    for (const [x, z, r] of [[0, 0, 0], [-.04, .02, .3], [.04, -.02, -.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.03, .2, .01), M.paint(0x2f8a3a, .6)); l.position.set(x, .12, z); l.rotation.z = r; g.add(l); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

export default {
  id: 'soup', icon: 'soup', color: '#ff8a5c', pos, mapAt, narr: 'game_soup', radius: 3.5,
  build(ctx) {
    const { scene } = ctx; this.ctx = ctx;
    this.marker = beacon(scene, pos.x, pos.z, 'soup', this.color);
    const y = heightAt(-14, 89);
    // cook table + camp stove (concept 05b5)
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, .08, 1.0), M.paint(0x6b5a44, .8)); table.position.set(-14, y + .75, 89); table.castShadow = table.receiveShadow = true; scene.add(table);
    for (const [dx, dz] of [[-.75, -.42], [.75, -.42], [-.75, .42], [.75, .42]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .75, .05), M.metal(0x777777)); l.position.set(-14 + dx, y + .37, 89 + dz); scene.add(l); }
    const stove = new THREE.Mesh(new THREE.BoxGeometry(.55, .08, .4), M.paint(0x2a2a28, .5, .4)); stove.position.set(-14.35, y + .8, 89); scene.add(stove);
    this.flames = [0, 1, 2, 3].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(.04, .1, 6), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: .85 })); f.position.set(-14.45 + (i % 2) * .18, y + .88, 88.95 + Math.floor(i / 2) * .12); scene.add(f); return f; });
    prop(scene, 'pot_enamel_01', -14.35, 89, { y: .86 });
    this.potSteam = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); this.potSteam.position.set(-14.35, y + 1.35, 89); this.potSteam.scale.set(.4, .5, 1); scene.add(this.potSteam);
    world.addBox(-14, 89, .95, .55);
    // baskets of vegetables on the table
    this.veg3d = VEG.map((v, i) => {
      const m = vegMesh(v.id); const side = i < 3 ? 1 : -1, k = i % 3;
      m.position.set(-13.55 + side * .15, y + .82, 88.7 + k * .18); m.scale.setScalar(1.1); scene.add(m); return m;
    });
    // kid-safe patient on a cot beside the tent (tired, under a blanket — no gore)
    const cot = new THREE.Group(); cot.position.set(-10.2, y, 93.2); cot.rotation.y = -.5; scene.add(cot);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, .12, .7), M.paint(0x5a4a38, .8)); frame.position.y = .42; cot.add(frame);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(1.7, .08, .62), M.cotton(0xd8d0c0)); mat.position.y = .5; cot.add(mat);
    for (const [x, z] of [[-.8, -.28], [.8, -.28], [-.8, .28], [.8, .28]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, .4, .06), M.paint(0x4a3a2a, .8)); leg.position.set(x, .2, z); cot.add(leg); }
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.3, .12, .58), M.cotton(0x6a8aaa)); blanket.position.set(.15, .6, 0); cot.add(blanket);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 10), M.paint(0xe8c8a8, .6)); head.position.set(-.7, .62, 0); cot.add(head); this.patientHead = head;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), M.paint(0x3a2a1a, .7)); hair.position.set(-.7, .7, -.02); hair.scale.set(1, .6, 1); cot.add(hair);
    this.heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.TextureLoader().load(iconURL('heart', { col: '#d8392c', size: 128 })), transparent: true, opacity: 0, depthWrite: false, fog: false })); this.heart.position.set(-10.9, y + 1.4, 93.2); this.heart.scale.set(.45, .45, 1); scene.add(this.heart);
    world.addBox(-10.2, 93.2, .95, .4, -.5);
    ctx.makeCrew({ x: -15.8, z: 89.6, face: Math.PI * .6, color: 0xe8d24a, medic: true });
    // overlay: wood table, need-picture, 2x3 veg buttons, stir spoon
    const ov = this.ov = document.createElement('div'); ov.id = 'soupov';
    ov.innerHTML = `<div class="sp-panel">
      <div class="sp-top"><div class="sp-need"><img alt=""><i></i></div><div class="sp-pips">${'<i></i>'.repeat(ROUNDS)}</div></div>
      <div class="sp-pot"><b class="steam s1"></b><b class="steam s2"></b><b class="steam s3"></b></div>
      <div class="sp-grid">${VEG.map(v => `<button class="sp-btn" data-id="${v.id}" aria-label="${v.id}" style="--c:${v.col}"><img src="${iconURL(v.id, { size: 160 })}" alt=""></button>`).join('')}</div>
      <button class="sp-stir" aria-label="Stir"><img src="${iconURL('spoon', { col: '#161616', bg: '#f4d21b', size: 160 })}" alt=""></button>
    </div>`;
    document.body.appendChild(ov);
    ov.querySelector('.sp-panel').style.backgroundImage = `url(${woodURL()})`;
    this.btns = [...ov.querySelectorAll('.sp-btn')];
    this.btns.forEach((el, i) => el.addEventListener('pointerdown', e => { e.preventDefault(); this.press(i); }));
    ov.querySelector('.sp-stir').addEventListener('pointerdown', e => { e.preventDefault(); this.stir(); });
    this.needImg = ov.querySelector('.sp-need img');
  },
  start(ctx) {
    this.active = true; this.round = 0; this.used = []; this.state = 'intro'; this.misses = 0; this.idle = 0; this.token = (this.token || 0) + 1; this.want = -1;
    this.marker.visible = false; this.ov.classList.add('on'); this.ov.classList.remove('stir', 'boil');
    this.ov.querySelectorAll('.sp-pips i').forEach(p => p.classList.remove('on')); this.btns.forEach(b => b.classList.remove('lit', 'nope', 'hint'));
    ctx.ui.clearAction(); ctx.ui.setExit(() => this.stop(ctx, true));
    this.plays = (this.plays || 0) + 1;
    ctx.Narrator.play(this.plays > 1 || ctx.points.has('soup_win') ? 'soup_again' : 'soup_intro', { prio: 5 });
    this.flow(this.token);
    return true;
  },
  async waitVoice(tok, max = 16000) { const t0 = performance.now(); await sleep(300); while (this.ctx.Narrator.busy() && performance.now() - t0 < max) { await sleep(120); if (tok !== this.token) return; } },
  async flow(tok) { await this.waitVoice(tok); if (tok !== this.token) return; this.next(tok); },
  next(tok) {
    let k; do { k = Math.floor(Math.random() * VEG.length); } while (this.used.includes(k));
    this.used.push(k); this.want = k; this.ask(tok);
  },
  async ask(tok) {
    this.state = 'ask'; this.idle = 0; this.ov.classList.remove('stir');
    const v = VEG[this.want]; this.needImg.src = iconURL(v.id, { size: 200 }); this.ov.querySelector('.sp-need').classList.add('on');
    this.ctx.Narrator.play('soup_need_' + v.id, { prio: 5 });
    if (this.round === 0 && this.misses === 0 && this.used.length === 1) { await this.waitVoice(tok, 6000); if (tok !== this.token) return; this.ctx.Narrator.play('soup_turn', { prio: 4, queue: true }); }
    this.state = 'input'; this.idle = 0;
  },
  press(i) {
    if (!this.active || this.state !== 'input') return;
    this.idle = 0; const tok = this.token; this.ctx.Sfx.click();
    const el = this.btns[i]; el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 280);
    if (i !== this.want) {
      this.state = 'oops'; this.misses++; this.ctx.Sfx.tone(180, .3, { g: .12, type: 'sine', slide: .7 });
      el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 500);
      this.ctx.Narrator.play('soup_oops', { prio: 5 });
      (async () => { await this.waitVoice(tok, 6000); if (tok === this.token) this.ask(tok); })();
      return;
    }
    // right vegetable: splash into the pot
    this.state = 'done'; this.ctx.Sfx.burst({ dur: .18, f: 600, q: 1, g: .2 }); this.ctx.Sfx.tone(520, .2, { g: .1, slide: 1.4 });
    this.ov.classList.add('drop'); setTimeout(() => this.ov.classList.remove('drop'), 600);
    this.ov.querySelectorAll('.sp-pips i')[this.round].classList.add('on');
    this.ctx.points.add('soup_r' + (this.round + 1), 5, null, { icon: VEG[i].id, color: VEG[i].col });
    this.round++; this.boil = Math.min(1, (this.boil || 0) + .2);
    if (this.round >= ROUNDS) return this.toStir(tok);
    this.ctx.Narrator.play(['soup_good1', 'soup_good2', 'soup_good3', 'soup_good2'][Math.min(3, this.round - 1)], { prio: 5 });
    (async () => { await this.waitVoice(tok, 6000); if (tok === this.token) this.next(tok); })();
  },
  async toStir(tok) {
    this.state = 'stir'; this.want = -1; this.ov.classList.add('stir', 'boil'); this.ctx.Narrator.play('soup_stir', { prio: 6 }); this.ctx.Sfx.chime();
    this.idle = 0;
  },
  stir() {
    if (!this.active || this.state !== 'stir') return;
    this.state = 'win'; this.ov.querySelector('.sp-stir').classList.add('go'); this.ctx.Sfx.whir(); this.win(this.token);
  },
  async win(tok) {
    const ctx = this.ctx; this.boil = 1;
    const first = ctx.points.add('soup_win', 20, null, { icon: 'soup', color: '#ff8a5c' });
    if (!first) ctx.points.add('soup_win_' + Date.now(), 5, null, { icon: 'soup', color: '#ff8a5c' });
    if (ctx.ranks) ctx.ranks.mission('soup');
    ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write();
    await this.waitVoice(tok, 5000); if (tok !== this.token) return;
    ctx.Narrator.play('soup_win', { prio: 6 }); ctx.Sfx.win(); ctx.ui.celebrate();
    this.heal = 0.001;
    await sleep(6500); if (tok !== this.token) return;
    this.stop(ctx, false);
  },
  stop(ctx, early) {
    if (!this.active) return; this.active = false; this.token++; this.state = 'off';
    this.ov.classList.remove('on', 'stir', 'boil', 'drop'); this.marker.visible = true; ctx.ui.setExit(null);
    this.btns.forEach(b => b.classList.remove('lit', 'nope', 'hint')); this.ov.querySelector('.sp-stir').classList.remove('go');
    if (early) ctx.Narrator.play('soup_bye', { prio: 6 });
    ctx.gameEnded(this);
  },
  update(dt, ctx) {
    this.marker.update(dt); const t = (this.t = (this.t || 0) + dt);
    this.flames.forEach((f, i) => { f.scale.y = .7 + .5 * Math.abs(Math.sin(t * 8 + i)); f.material.opacity = .55 + .35 * Math.sin(t * 10 + i); });
    const b = this.boil || 0; this.potSteam.material.opacity = .15 * b + (this.active ? .1 : 0); this.potSteam.position.y = heightAt(-14.35, 89) + 1.25 + .2 * Math.sin(t * 2);
    if (this.heal) { this.heal = Math.min(1, this.heal + dt * .4); this.patientHead.position.y = .62 + this.heal * .18; this.heart.material.opacity = Math.min(1, this.heal * 1.4) * (.7 + .3 * Math.sin(t * 3)); this.heart.position.y = heightAt(-10.9, 93.2) + 1.3 + this.heal * .3; if (this.heal >= 1 && !this.active) { this.heal = 0; this.heart.material.opacity = 0; this.patientHead.position.y = .62; } }
    if (!this.active) return;
    if (Math.hypot(ctx.hero.pos.x - pos.x, ctx.hero.pos.z - pos.z) > 22) return this.stop(ctx, true);
    if (this.state === 'input') {
      this.idle += dt;
      if (this.idle > 12) { this.idle = 0; ctx.Narrator.play('soup_hint', { prio: 4 }); this.btns[this.want].classList.add('hint'); setTimeout(() => this.btns[this.want] && this.btns[this.want].classList.remove('hint'), 2500); }
    }
    if (this.state === 'stir' && (this.idle += dt) > 12) { this.idle = 0; ctx.Narrator.play('soup_stir', { prio: 4 }); }
  },
};
