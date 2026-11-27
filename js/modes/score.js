// POINTS — a star counter in the HUD. Other modes call ctx.points.add(id, pts, line) when a collectible is picked up;
// picked ids + score are saved in localStorage (save.pts). Tap the counter to hear what gives points.
import { iconURL } from '../icons.js';
const $ = s => document.querySelector(s);
const MILESTONES = [100, 250, 500, 1000];

const score = {
  id: 'score',
  build(ctx) {
    this.ctx = ctx; const sv = ctx.save.pts || {}; this.score = sv.score || 0; this.got = new Set(sv.got || []); this.miles = new Set(sv.miles || []);
    const el = document.createElement('button'); el.id = 'score'; el.setAttribute('aria-label', 'Points');
    el.innerHTML = `<img src="${iconURL('star', { col: '#161616', bg: '#ffd23a', size: 96 })}" alt=""><b>0</b>`; $('#hud').appendChild(el); this.el = el;
    el.onclick = () => { ctx.Sfx.click(); ctx.Narrator.play('score_tap', { prio: 5 }); };
    this.fly = document.createElement('div'); this.fly.id = 'scorefly'; document.body.appendChild(this.fly);
    ctx.points = this; this.show();
  },
  has(id) { return this.got.has(id); },
  show() { this.el.querySelector('b').textContent = this.score; },
  persist() { this.ctx.save.pts = { score: this.score, got: [...this.got], miles: [...this.miles] }; this.ctx.save.write(); },
  add(id, pts, line, { icon = 'star', color = '#ffd23a' } = {}) {
    if (this.got.has(id)) return false;
    const ctx = this.ctx; this.got.add(id); const before = this.score; this.score += pts; this.persist(); this.show();
    ctx.Sfx.chime(); this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop');
    this.fly.innerHTML = `<img src="${iconURL(icon, { bg: color, ring: '#161616', size: 160 })}" alt=""><b>+${pts}</b>`; this.fly.classList.remove('on'); void this.fly.offsetWidth; this.fly.classList.add('on');
    if (line) ctx.Narrator.play(line, { prio: 6 });
    const m = MILESTONES.find(v => before < v && this.score >= v && !this.miles.has(v));
    if (m) { this.miles.add(m); this.persist(); ctx.Narrator.play('score_' + m, { prio: 4, queue: true }); }
    return true;
  },
  reset() { this.score = 0; this.got.clear(); this.miles.clear(); this.persist(); this.show(); },
  update() { },
};
export default score;
