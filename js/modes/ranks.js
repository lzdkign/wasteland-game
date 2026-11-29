// RANKS — picture badges earned with points and finished missions (hunt, puppy, mini-game wins).
// Shown on the HUD under the star counter and as a patch on the explorer's suit. Rookie is the start.
import * as THREE from 'three';
import { iconURL } from '../icons.js';
import { M } from '../materials.js';

export const RANKS = [
  { id: 'rookie', line: null, pts: 0, missions: 0, color: '#b8b3a6' },
  { id: 'scout', line: 'rank_scout', pts: 40, missions: 0, color: '#7ecf5a' },
  { id: 'ranger', line: 'rank_ranger', pts: 120, missions: 1, color: '#5aa0e8' },
  { id: 'chief', line: 'rank_chief', pts: 250, missions: 2, color: '#f2c318' },
];
const MISSIONS = ['hunt', 'puppy', 'bunker', 'firefly', 'geiger', 'soup', 'radio', 'lab'];

function badgeMesh(id, color) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.055, 20), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const im = new Image(); im.src = iconURL(id, { col: '#161616', size: 128 });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  im.onload = () => { c.clearRect(0, 0, 128, 128); c.drawImage(im, 0, 0, 128, 128); tex.needsUpdate = true; };
  const face = new THREE.Mesh(new THREE.CircleGeometry(.048, 20), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = .002; g.add(disc, face); g.rotation.set(-.15, 0, 0); return g;
}

const ranks = {
  id: 'ranks',
  build(ctx) {
    this.ctx = ctx; this.missions = new Set(ctx.save.missions || []);
    this.idx = Math.max(0, RANKS.findIndex(r => r.id === (ctx.save.rank || 'rookie'))); if (this.idx < 0) this.idx = 0;
    const el = this.el = document.createElement('button'); el.id = 'rankbadge'; el.setAttribute('aria-label', 'Badge');
    document.querySelector('#hud').appendChild(el);
    el.onclick = () => { ctx.Sfx.click(); const r = RANKS[this.idx]; ctx.Narrator.play(r.line || 'score_tap', { prio: 4 }); };
    this.paint();
    ctx.ranks = this;
    // hook points.add so a new total can promote
    const pts = ctx.points, add = pts.add.bind(pts);
    pts.add = (id, n, line, opt) => { const ok = add(id, n, line, opt); this.check(); return ok; };
  },
  ready(ctx) { this.attach(); this.check(true); },
  attach() {
    const fig = this.ctx.hero.fig;
    if (this.patch && this.patch.parent) this.patch.parent.remove(this.patch);
    const r = RANKS[this.idx]; this.patch = badgeMesh(r.id, parseInt(r.color.slice(1), 16));
    // slightly to the explorer's left chest, sitting on the fabric
    this.patch.position.set(.09, .02, .12); fig.rig.attach('chest', this.patch);
  },
  mission(id) {
    if (!MISSIONS.includes(id) || this.missions.has(id)) return;
    this.missions.add(id); this.persist(); this.check();
  },
  persist() { this.ctx.save.rank = RANKS[this.idx].id; this.ctx.save.missions = [...this.missions]; this.ctx.save.write(); },
  paint() {
    const r = RANKS[this.idx]; this.el.style.backgroundImage = `url(${iconURL(r.id, { col: '#161616', bg: r.color, ring: '#161616', size: 160 })})`;
    this.el.dataset.id = r.id; this.el.style.borderColor = r.color;
  },
  current() { return RANKS[this.idx].id; },
  check(silent) {
    const pts = (this.ctx.points && this.ctx.points.score) || 0, n = this.missions.size;
    // also count already-won mini-games / hunt from save in case we loaded mid-progress
    if (this.ctx.points) {
      if (this.ctx.points.has('bunker_win')) this.missions.add('bunker');
      if (this.ctx.points.has('firefly_win')) this.missions.add('firefly');
      if (this.ctx.points.has('soup_win')) this.missions.add('soup');
      if (this.ctx.points.has('radio_win')) this.missions.add('radio');
    }
    if (this.ctx.save.hunt && this.ctx.save.hunt.done) this.missions.add('hunt');
    if ((this.ctx.save.labFound || []).length >= 5) this.missions.add('lab');
    let want = 0;
    for (let i = RANKS.length - 1; i >= 0; i--) { const r = RANKS[i]; if (pts >= r.pts && n >= r.missions) { want = i; break; } }
    if (want > this.idx) {
      this.idx = want; this.persist(); this.paint(); this.attach();
      if (!silent) { this.pending = RANKS[this.idx]; this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop'); if (!this.ctx.activeGame) this.announce(); }
    }
  },
  announce() { const r = this.pending; if (!r || !r.line) return; this.pending = null; this.ctx.Narrator.play(r.line, { prio: 5, queue: true }); this.ctx.Sfx.win(); this.ctx.ui.celebrate(); },
  update() { if (this.pending && !this.ctx.activeGame) this.announce(); },
};
export default ranks;
