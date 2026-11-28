// PUPPY RESCUE — a lost puppy in the open land west of camp. Barking, a map paw, a ground arrow
// and a glowing beacon make the puppy easy to find with no reading. It then follows the explorer
// to the vet tent at camp (safe area, next to the medic). Audio-first, very forgiving.
import * as THREE from 'three';
import { heightAt } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';
import { glowSprite } from '../pickups.js';
import { bindPress } from '../ui.js';
import { picto } from '../icons.js';

const PUP = { x: -36, z: 70 }, VET = { x: -20, z: 96 }, PICK_R = 2.2, HOME_R = 3.2, HINT = 40;
const $ = s => document.querySelector(s);

function arrowMesh(color = 0xff9ad2) {
  const s = new THREE.Shape(); s.moveTo(0, 1.1); s.lineTo(.62, .3); s.lineTo(.24, .3); s.lineTo(.24, -.7); s.lineTo(-.24, -.7); s.lineTo(-.24, .3); s.lineTo(-.62, .3); s.closePath();
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const g = new THREE.Group(); g.add(m); g.renderOrder = 4; return g;
}

function pawTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#ff9ad2'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill();
  c.strokeStyle = '#161616'; c.lineWidth = 16; c.stroke();
  c.fillStyle = '#161616'; picto(c, 'paw', 128, 128, 78);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function skyMark(color = 0xff9ad2) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.28, .7, 32, 10, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
  beam.position.y = 16; g.add(beam); g.userData.beam = beam;
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .92, fog: false }));
  balloon.position.y = 9.2; g.add(balloon);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 8.4, 6), new THREE.MeshBasicMaterial({ color: 0x161616, fog: false }));
  string.position.y = 4.6; g.add(string);
  const ico = new THREE.Sprite(new THREE.SpriteMaterial({ map: pawTex(), transparent: true, depthWrite: false, fog: false, sizeAttenuation: false }));
  ico.scale.set(.12, .12, 1); ico.position.y = 9.2; ico.renderOrder = 6; g.add(ico); g.userData.ico = ico;
  return g;
}

function makePuppy() {
  const g = new THREE.Group(), fur = M.wool(0x6b4220), dark = M.paint(0x3a2a18, .5), pink = M.paint(0xe8a090, .5), nose = M.paint(0x1a1a1a, .4), red = M.paint(0xc43a2c, .5);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.SphereGeometry(.13, 14, 10), fur, 0, .22, .02, 1.15, .9, 1.4);           // body
  add(new THREE.SphereGeometry(.1, 12, 10), fur, 0, .32, .2);                             // head
  add(new THREE.SphereGeometry(.035, 8, 6), fur, -.08, .4, .18, .7, 1.3, .5);             // ears
  add(new THREE.SphereGeometry(.035, 8, 6), fur, .08, .4, .18, .7, 1.3, .5);
  add(new THREE.SphereGeometry(.03, 8, 6), dark, 0, .3, .28, 1, .7, .8);                  // snout
  add(new THREE.SphereGeometry(.015, 8, 6), nose, 0, .31, .32);
  add(new THREE.SphereGeometry(.012, 6, 6), M.paint(0x161616, .3), -.035, .34, .28);
  add(new THREE.SphereGeometry(.012, 6, 6), M.paint(0x161616, .3), .035, .34, .28);
  add(new THREE.TorusGeometry(.12, .018, 8, 16), red, 0, .28, .1, Math.PI / 2, 0, 0);
  const tail = add(new THREE.SphereGeometry(.03, 8, 6), fur, 0, .3, -.18, .6, .6, 1.6); tail.name = 'tail';
  for (const [x, z] of [[-.07, .08], [.07, .08], [-.07, -.08], [.07, -.08]]) add(new THREE.CylinderGeometry(.025, .02, .14, 8), fur, x, .07, z);
  g.userData.tail = tail; g.scale.setScalar(1.7); return g;
}

const puppy = {
  id: 'puppy', state: 'wait', t: 0, idle: 0, barkT: 0,
  build(ctx) {
    this.ctx = ctx;
    const root = this.root = new THREE.Group(); root.position.set(PUP.x, heightAt(PUP.x, PUP.z), PUP.z); ctx.scene.add(root);
    this.dog = makePuppy(); root.add(this.dog);
    this.glow = glowSprite('#ffb0d8', 1.6, .8); this.glow.position.y = .9; root.add(this.glow);
    this.mark = skyMark(); this.mark.position.copy(root.position); this.mark.visible = true; ctx.scene.add(this.mark);
    this.vetMark = skyMark(); this.vetMark.position.set(VET.x, heightAt(VET.x, VET.z), VET.z); this.vetMark.visible = false; ctx.scene.add(this.vetMark);
    this.arrow = arrowMesh(); this.arrow.visible = false; ctx.scene.add(this.arrow);
    this.vetGlow = glowSprite('#ffb0d8', 0, 0); this.vetGlow.position.set(VET.x, heightAt(VET.x, VET.z) + 2.2, VET.z); ctx.scene.add(this.vetGlow);
    const hud = this.hud = document.createElement('div'); hud.id = 'puphud';
    hud.innerHTML = `<img class="pic" src="${iconURL('paw', { bg: '#ff9ad2', ring: '#161616', size: 160 })}" alt=""><i class="arr"></i><button class="x" aria-label="Stop helping the puppy"></button>`;
    document.body.appendChild(hud);
    const xb = hud.querySelector('.x'); xb.innerHTML = `<img src="${iconURL('close', { col: '#fff', size: 96 })}" alt="">`;
    bindPress(xb, () => this.cancel());
    ctx.puppy = this;
  },
  ready(ctx) {
    this.pin = ctx.ui.mapPin({ id: 'puppy', x: PUP.x, z: PUP.z, mx: -40, mz: 72 }, 'paw', '#ff9ad2', '#161616', 'game puppin', () => ctx.api.travel(PUP.x, PUP.z + 2, { id: 'puppy' }));
    if (ctx.save.puppy) { this.finish(true); return; }
  },
  enter(ctx) {
    if (this.state !== 'wait' || ctx.save.puppy) return;
    setTimeout(() => { if (this.state === 'wait' && ctx.started) this.start(); }, 90000);
  },
  start() { // test / hint hook
    if (this.state === 'done' || this.ctx.save.puppy) return;
    this.state = 'seek'; this.hud.classList.add('on'); this.arrow.visible = true; this.root.visible = true;
    this.ctx.Narrator.play('pup_intro', { prio: 5 });
  },
  finish(silent) {
    this.state = 'done'; this.hud.classList.remove('on'); this.arrow.visible = false; this.vetGlow.scale.setScalar(0); if (this.ctx.guide) this.ctx.guide.clear('puppy');
    if (this.mark) this.mark.visible = false; if (this.vetMark) this.vetMark.visible = false;
    this.root.position.set(VET.x + .3, heightAt(VET.x + .3, VET.z - 2.3), VET.z - 2.3); this.root.rotation.y = Math.PI; this.root.visible = true; this.glow.visible = false;
    if (this.pin) { this.pin.style.left = (((-28) + 125) / 250) * 100 + '%'; this.pin.style.top = (((100) + 125) / 250) * 100 + '%'; this.pin.classList.add('home'); }
    if (!silent) {
      this.ctx.save.puppy = true; this.ctx.save.write();
      this.ctx.points.add('puppy_rescue', 25, 'pup_home', { icon: 'paw', color: '#ff9ad2' });
      this.ctx.Sfx.win(); this.ctx.ui.celebrate(); this.ctx.save.stars = (this.ctx.save.stars || 0) + 1; this.ctx.save.write();
      if (this.ctx.ranks) this.ctx.ranks.mission('puppy');
    }
  },
  update(dt, ctx) {
    this.t += dt; this.wag(dt);
    this.pulseMarks(ctx);
    if (this.state === 'wait') { // glow + occasional bark so the puppy is findable even before the spoken intro
      this.glow.material.opacity = .45 + .4 * Math.sin(this.t * 3);
      this.barkT -= dt; if (this.barkT <= 0 && ctx.realm === 'world') { const d = Math.hypot(ctx.hero.pos.x - PUP.x, ctx.hero.pos.z - PUP.z); if (d < 40) { ctx.Sfx.bark(); this.barkT = 3.5; } else this.barkT = 6; }
      if (ctx.started && ctx.realm === 'world' && Math.hypot(ctx.hero.pos.x - PUP.x, ctx.hero.pos.z - PUP.z) < PICK_R) this.tryStart();
      return;
    }
    if (this.state === 'done') return;
    if (ctx.realm !== 'world') return;
    const h = ctx.hero.pos, dog = this.root.position;
    this.glow.material.opacity = .5 + .4 * Math.sin(this.t * 3);
    this.wag(dt);
    // barking while lost, softer once following
    this.barkT -= dt;
    if (this.barkT <= 0 && (this.state === 'seek' || this.state === 'follow')) {
      const d = Math.hypot(h.x - dog.x, h.z - dog.z); this.ctx.Sfx.bark(); this.barkT = this.state === 'seek' ? 2.2 + Math.min(4, d / 12) : 5;
    }
    if (this.state === 'seek') {
      this.point(h, PUP.x, PUP.z, ctx);
      if (Math.hypot(h.x - PUP.x, h.z - PUP.z) < PICK_R) {
        this.state = 'follow'; ctx.Narrator.play('pup_found', { prio: 6 }); ctx.Sfx.chime(); ctx.ui.flash('paw', '#ff9ad2');
        this.vetGlow.scale.setScalar(2.2); this.vetGlow.material.opacity = .9;
        if (this.pin) { this.pin.classList.add('home'); }
      }
      this.idle += dt; if (this.idle > HINT && !ctx.Narrator.busy()) { this.idle = 0; ctx.Narrator.play('pup_hint', { prio: 3 }); }
      return;
    }
    if (this.state === 'follow') {
      // trot toward a point just behind the explorer
      const wantX = h.x - Math.sin(ctx.hero.heading) * 1.15, wantZ = h.z - Math.cos(ctx.hero.heading) * 1.15;
      const dx = wantX - dog.x, dz = wantZ - dog.z, d = Math.hypot(dx, dz);
      let spd = 0;
      if (d > .45) { spd = Math.min(3.6, d * 2.2); dog.x += dx / d * spd * dt; dog.z += dz / d * spd * dt; this.heading = Math.atan2(dx, dz); }
      dog.y = heightAt(dog.x, dog.z); this.root.rotation.y = this.heading || 0;
      this.dog.position.y = Math.abs(Math.sin(this.t * 10)) * (spd > .2 ? .05 : 0);
      this.point(h, VET.x, VET.z, ctx);
      this.vetGlow.material.opacity = .55 + .4 * Math.sin(this.t * 3);
      if (Math.hypot(dog.x - VET.x, dog.z - VET.z) < HOME_R && Math.hypot(h.x - VET.x, h.z - VET.z) < HOME_R + 1.5) this.finish(false);
    }
  },
  wag(dt) { const t = this.dog.getObjectByName('tail'); if (t) t.rotation.x = Math.sin(this.t * 8) * .6; },
  cancel() {
    if (this.state !== 'seek' && this.state !== 'follow') return;
    this.state = 'wait'; this.idle = 0; this.hud.classList.remove('on'); this.arrow.visible = false; if (this.ctx.guide) this.ctx.guide.clear('puppy');
    this.vetGlow.scale.setScalar(0); if (this.vetMark) this.vetMark.visible = false;
    if (this.pin) this.pin.classList.remove('home');
    this.root.position.set(PUP.x, heightAt(PUP.x, PUP.z), PUP.z); this.root.rotation.y = 0; this.root.visible = true; this.glow.visible = true;
    if (this.mark) { this.mark.visible = true; this.mark.position.copy(this.root.position); }
    this.ctx.Narrator.play('pup_cancel', { prio: 6 });
  },
  // walk up or tap the puppy (or its balloon) to start / resume the mission
  tryStart(fromTap) {
    if (this.state === 'done' || this.ctx.save.puppy) return false;
    if (this.state === 'wait') { this.start(); return true; }
    return false;
  },
  pulseMarks(ctx) {
    const bob = Math.sin(this.t * 2.2) * .25;
    const place = (m, x, z, on) => {
      if (!m) return; m.visible = !!on; if (!on) return;
      m.position.set(x, heightAt(x, z), z);
      m.userData.beam.material.opacity = .22 + .16 * Math.sin(this.t * 3);
      if (m.userData.ico) { m.userData.ico.position.y = 9.2 + bob; const d = Math.hypot(ctx.hero.pos.x - x, ctx.hero.pos.z - z); m.userData.ico.scale.setScalar(Math.max(.07, Math.min(.18, .07 + d * .0012))); }
    };
    const seeking = this.state === 'wait' || this.state === 'seek';
    const follow = this.state === 'follow';
    place(this.mark, this.root.position.x, this.root.position.z, seeking || follow);
    place(this.vetMark, VET.x, VET.z, follow);
  },
  point(h, x, z, ctx) {
    this.arrow.visible = false;
    if (ctx.guide) ctx.guide.set('puppy', h, { x, z }, { color: 0xff9ad2, icon: 'paw' });
    this.hud.classList.add('on');
  },
};
export default puppy;
