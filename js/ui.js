// HUD for non-readers: big picture buttons, spoken prompts, a picture map and the suit wardrobe.
import { iconURL } from './icons.js';
import { SUITS } from './figure.js';
import { LINES } from './data.js';
const $ = s => document.querySelector(s);

// Pointer-up (and a debounced click fallback) so big picture buttons always fire on iPhone.
// onclick alone is dropped when innerHTML is replaced mid-touch, or when a slight drag
// meets the page's touchmove preventDefault. Playwright .click() still hits the click path.
export function bindPress(el, fn) {
  if (!el || el.dataset.pressBound) return; el.dataset.pressBound = '1';
  let last = 0;
  const fire = (e) => {
    if (el.disabled || el.classList.contains('off')) return;
    if (e && e.type === 'pointerup' && e.button != null && e.button !== 0) return;
    if (e && e.clientX != null && e.type !== 'click') {
      const r = el.getBoundingClientRect(), pad = 10;
      if (e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) return;
    }
    const now = performance.now(); if (now - last < 400) { if (e) { e.preventDefault(); e.stopPropagation(); } return; }
    last = now; if (e) { e.preventDefault(); e.stopPropagation(); } fn(e);
  };
  el.addEventListener('pointerup', fire);
  el.addEventListener('click', fire);
  el.style.touchAction = 'manipulation';
}
const img = (name, o) => `<img src="${iconURL(name, o)}" alt="">`;

export const UI = {
  init(api) {
    this.api = api;
    $('#mapbtn').innerHTML = img('map', { col: '#161616' }); $('#suitbtn').innerHTML = img('hanger'); $('#replay').innerHTML = img('speaker');
    $('#micbtn').innerHTML = img('mic'); $('#exit').innerHTML = img('close', { col: '#fff' });
    bindPress($('#mapbtn'), () => api.openMap()); bindPress($('#suitbtn'), () => api.openWardrobe()); bindPress($('#replay'), () => api.replay());
    bindPress($('#suitbadge'), () => api.openWardrobe());
    bindPress($('#exit'), () => this._exit && this._exit());
    bindPress($('#action'), () => this._act && this._act());
    $('#wardrobe .close').innerHTML = img('close', { col: '#fff' }); bindPress($('#wardrobe .close'), () => this.closeWardrobe());
    $('#mapov .close').innerHTML = img('close', { col: '#fff' }); bindPress($('#mapov .close'), () => this.closeMap());
  },
  // ---- action button (bottom right) ----
  setAction({ icon, color = '#9fdc6a', onTap }) {
    const a = $('#action');
    // only rewrite the picture when the icon changes — rebuilding innerHTML every frame
    // cancels in-flight iOS touches, so the play button looked "dead"
    if (a.dataset.icon !== icon) { a.innerHTML = img(icon); a.dataset.icon = icon; }
    if (a.dataset.col !== color) { a.style.background = color; a.dataset.col = color; }
    a.classList.add('on'); this._act = onTap;
  },
  clearAction() { const a = $('#action'); a.classList.remove('on', 'pulse'); this._act = null; },
  pulseAction(v) { $('#action').classList.toggle('pulse', !!v); },
  setExit(fn) { this._exit = fn; $('#exit').classList.toggle('on', !!fn); },
  flash(icon, color) { const f = $('#flash'); f.innerHTML = img(icon, { col: '#fff' }); f.style.background = color; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
  celebrate() { const c = $('#celebrate'); c.innerHTML = ''; for (let i = 0; i < 26; i++) { const s = document.createElement('i'); s.style.backgroundImage = `url(${iconURL('star', { col: ['#f2c318', '#9fdc6a', '#ff8a5c', '#5aa0e8'][i % 4], size: 96 })})`; s.style.left = 10 + Math.random() * 80 + '%'; s.style.animationDelay = Math.random() * .8 + 's'; s.style.setProperty('--dx', (Math.random() - .5) * 200 + 'px'); c.appendChild(s); } c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); },
  caption(id) { const c = $('#caption'); if (!id || !LINES[id]) { c.classList.remove('on'); return; } c.textContent = LINES[id].t; c.classList.add('on'); },
  setSuitBadge(url, color) { const b = $('#suitbadge'); b.style.backgroundImage = `url(${url})`; b.style.borderColor = color; },
  setZone(color, depth, infected) {
    $('#zonedot').style.background = color; $('#vignette').style.opacity = Math.min(.85, depth * .55 + (infected ? .35 : 0));
    $('#vignette').classList.toggle('sick', !!infected);
  },
  // ---- crew speech bubble: picture of the suit you need ----
  bubble(show, x, y, url, color) { const b = $('#bubble'); b.classList.toggle('on', !!show); if (!show) return; x = Math.min(innerWidth - 300, Math.max(150, x)); y = Math.min(innerHeight - 40, Math.max(250, y)); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; if (url && b.dataset.u !== url) { b.dataset.u = url; b.querySelector('.pic').style.backgroundImage = `url(${url})`; b.style.borderColor = color; } },
  // little comic bubble over a talking person (caption is the spoken line)
  talkBub(show, x, y) { const b = $('#talkbub'); if (!b) return; b.classList.toggle('on', !!show); if (!show) return; x = Math.min(innerWidth - 40, Math.max(40, x)); y = Math.min(innerHeight - 20, Math.max(40, y)); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; },
  // ---- wardrobe ----
  buildWardrobe(thumbs) {
    const g = $('#wardrobe .grid'); g.innerHTML = '';
    for (const s of SUITS) {
      if (s.id === 'P') continue;
      const b = document.createElement('button'); b.className = 'card' + (s.hist ? ' hist' : ''); b.dataset.id = s.id;
      b.innerHTML = `<div class="pic" style="background-image:url(${thumbs[s.id]})"></div><div class="badge" style="background:${s.icon}">${s.hist ? img('clock', { col: '#fff', size: 96 }) : `<span>${s.id}</span>`}</div>`;
      b.onclick = () => this.api.wear(s.id); g.appendChild(b);
    }
  },
  openWardrobe(cur) { $('#wardrobe').classList.add('on'); this.markWorn(cur); },
  markWorn(cur) { document.querySelectorAll('#wardrobe .card').forEach(c => c.classList.toggle('worn', c.dataset.id === cur)); },
  closeWardrobe() { $('#wardrobe').classList.remove('on'); },
  wardrobeOpen() { return $('#wardrobe').classList.contains('on'); },
  // ---- map ----
  buildMap(mapURL, extent, rings, places, games) {
    const m = $('#mo-map'); m.innerHTML = `<img class="aerial" src="${mapURL}" alt="">`; this.extent = extent;
    const P = (x, z) => [((x + extent) / (2 * extent)) * 100, ((z + extent) / (2 * extent)) * 100];
    for (const r of rings) { const d = document.createElement('div'); d.className = 'ring'; d.dataset.id = r.id; const s = r.r / extent * 100, cx = r.cx ?? 0, cz = r.cz ?? 0; d.style.cssText = `left:${(cx + extent) / (2 * extent) * 100}%;top:${(cz + extent) / (2 * extent) * 100}%;width:${s}%;height:${s}%;border-color:${r.color};background:${r.color}33`; d.innerHTML = `<b style="background:${r.color}">${r.id}</b>`; m.appendChild(d); }
    const add = (p, icon, bg, ring, cls, onTap) => this.mapPin(p, icon, bg, ring, cls, onTap);
    for (const p of places) add(p, p.icon, p.bg, p.ring, 'place', () => this.api.travel(p.x, p.z, p));
    for (const g of games) add(g.mapAt ? { ...g.pos, ...g.mapAt } : g.pos, g.icon, g.color, null, 'game' + (g.soon ? ' soon' : ''), () => this.api.travel(g.pos.x - 1.8, g.pos.z + 2.2, g));
    const me = document.createElement('div'); me.className = 'me'; me.innerHTML = img('person', { col: '#fff', bg: '#2a7de1', size: 96 }); m.appendChild(me); this.me = me;
  },
  // a picture pin on the map (used by areas, games and modes such as the scavenger hunt)
  mapPin(p, icon, bg, ring, cls, onTap) {
    const e = this.extent, m = $('#mo-map'), b = document.createElement('button'); b.className = 'pin ' + (cls || ''); b.dataset.id = p.id || icon; b.setAttribute('aria-label', p.id || icon);
    b.style.left = (((p.mx ?? p.x) + e) / (2 * e)) * 100 + '%'; b.style.top = (((p.mz ?? p.z) + e) / (2 * e)) * 100 + '%'; b.innerHTML = img(icon, { bg, ring: ring || '#161616', size: 128 }); b.onclick = onTap;
    if (this.me && this.me.parentNode === m) m.insertBefore(b, this.me); else m.appendChild(b); return b;
  },
  openMap(hero) { $('#mapov').classList.add('on'); this.updateMe(hero); },
  updateMe(hero) { if (!this.me) return; const e = this.extent; this.me.style.left = ((hero.x + e) / (2 * e)) * 100 + '%'; this.me.style.top = ((hero.z + e) / (2 * e)) * 100 + '%'; },
  closeMap() { $('#mapov').classList.remove('on'); },
  fade(v) { $('#fade').classList.toggle('on', v); },
};
