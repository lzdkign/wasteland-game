// Tap-to-read-and-spell: short words on signs around the wasteland. Tap one and George
// reads it, then spells it out letter by letter while the letters light up. Not a scored
// spelling game — just a way for kids who are learning to read to hear the words they see.
import * as THREE from 'three';
import { heightAt } from '../world.js';
import { M } from '../materials.js';
import { bindPress } from '../ui.js';
import { iconURL } from '../icons.js';

export const WORDS = [
  { id: 'camp', t: 'CAMP', x: 3.2, z: 90 },
  { id: 'safe', t: 'SAFE', x: -8, z: 98 },
  { id: 'gate', t: 'GATE', x: 2.2, z: 32.5 },
  { id: 'door', t: 'DOOR', x: 14, z: 78 },
  { id: 'suit', t: 'SUIT', x: 9.2, z: 97.2 },
  { id: 'star', t: 'STAR', x: -6, z: 86 },
  { id: 'map', t: 'MAP', x: 6.5, z: 84 },
  { id: 'dog', t: 'DOG', x: -22, z: 94 },
  { id: 'soup', t: 'SOUP', x: -14, z: 88.8 },
  { id: 'hide', t: 'HIDE', x: 1.5, z: 71.5 },
  { id: 'home', t: 'HOME', x: -3.2, z: 96 },
  { id: 'lab', t: 'LAB', x: -44.2, z: -27.2 },
];

function wordTex(text) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#f4ecd4'; c.fillRect(0, 0, 512, 256);
  c.strokeStyle = '#161616'; c.lineWidth = 14; c.strokeRect(10, 10, 492, 236);
  c.fillStyle = '#161616'; c.font = '900 120px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 256, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const words = {
  id: 'words', open: null, t: 0, marks: [],
  build(ctx) {
    this.ctx = ctx;
    for (const w of WORDS) {
      const g = new THREE.Group(); const y = heightAt(w.x, w.z);
      g.position.set(w.x, y, w.z); ctx.scene.add(g);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.6, 6), M.paint(0x5a4030, .9));
      post.position.y = 0.8; post.castShadow = true; g.add(post);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.7, .06), M.paint(0xe8d9b0, .8));
      board.position.y = 1.7; board.castShadow = true; g.add(board);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.6), new THREE.MeshBasicMaterial({ map: wordTex(w.t) }));
      face.position.set(0, 1.7, 0.04); g.add(face);
      const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.04; g.add(back);
      this.marks.push({ w, g, y });
    }
    const ov = this.ov = document.createElement('div'); ov.id = 'wordov';
    ov.innerHTML = `<div class="wo-card"><button class="wo-x" aria-label="Close"></button><div class="wo-word"></div><p class="wo-hint">Tap a letter to hear it. Tap the word to hear it again.</p></div>`;
    document.body.appendChild(ov);
    bindPress(ov.querySelector('.wo-x'), () => this.close());
    ov.querySelector('.wo-x').innerHTML = `<img src="${iconURL('close', { col: '#fff', size: 96 })}" alt="">`;
    ctx.words = this;
  },
  ready() {},
  isOpen() { return this.ov.classList.contains('on'); },
  close() { this.ov.classList.remove('on'); this.open = null; this._spellT && clearTimeout(this._spellT); },
  show(w) {
    const ctx = this.ctx; this.open = w; this.ov.classList.add('on');
    const box = this.ov.querySelector('.wo-word'); box.innerHTML = '';
    [...w.t].forEach((ch, i) => {
      const b = document.createElement('button'); b.className = 'wo-l'; b.textContent = ch; b.dataset.i = i;
      bindPress(b, () => this.letter(ch, i));
      box.appendChild(b);
    });
    this.speak(w);
  },
  speak(w) {
    const ctx = this.ctx;
    ctx.Narrator.play('word_' + w.id, { prio: 6 });
    this.highlightSpell(w.t);
  },
  highlightSpell(text) {
    const els = [...this.ov.querySelectorAll('.wo-l')];
    els.forEach(e => e.classList.remove('on'));
    let i = 0; clearInterval(this._spellT);
    // wait a beat for "This word says X", then light each letter
    this._spellT = setInterval(() => {
      els.forEach(e => e.classList.remove('on'));
      if (i < els.length) { els[i].classList.add('on'); i++; }
      else { clearInterval(this._spellT); this._spellT = null; }
    }, 550);
  },
  letter(ch, i) {
    const els = [...this.ov.querySelectorAll('.wo-l')];
    els.forEach(e => e.classList.toggle('on', +e.dataset.i === i));
    this.ctx.Narrator.play('letter_' + ch.toLowerCase(), { prio: 6 });
  },
  tryTap(sx, sy) {
    const ctx = this.ctx; if (ctx.realm !== 'world' || ctx.activeGame || ctx.overlay && this.isOpen()) return false;
    const cam = ctx.camera, w = innerWidth, h = innerHeight, p = ctx.hero.pos;
    let best = null, bd = 1e9;
    for (const m of this.marks) {
      const d = Math.hypot(p.x - m.w.x, p.z - m.w.z);
      if (d > 16) continue;
      const v = new THREE.Vector3(m.w.x, m.y + 1.7, m.w.z).project(cam);
      if (v.z >= 1) continue;
      const px = (v.x * .5 + .5) * w, py = (-v.y * .5 + .5) * h;
      const hit = Math.hypot(sx - px, sy - py);
      const allow = 110 + Math.max(0, 10 - d) * 8;
      if (hit < allow && hit < bd) { bd = hit; best = m.w; }
    }
    if (!best) return false;
    this.show(best);
    return true;
  },
  update() {},
};
export default words;
