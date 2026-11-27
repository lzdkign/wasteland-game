// Bold pictograms for non-readers, drawn on canvas (used on 3D signs and as HTML button images).
const cache = new Map();
export function picto(c, name, x, y, s, col = '#161616') {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const P = (pts) => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); c.fill(); };
  const circ = (cx, cy, r, fill = true) => { c.beginPath(); c.arc(cx, cy, r, 0, 7); fill ? c.fill() : c.stroke(); };
  switch (name) {
    case 'hanger': c.lineWidth = 12; c.beginPath(); c.arc(0, -52, 16, Math.PI, Math.PI * 2.4); c.lineTo(0, -22); c.lineTo(-90, 40); c.lineTo(90, 40); c.lineTo(0, -22); c.stroke(); break;
    case 'cross': c.fillRect(-22, -75, 44, 150); c.fillRect(-75, -22, 150, 44); break;
    case 'map': c.lineWidth = 9; P([[-85, -55], [-30, -75], [30, -55], [85, -75], [85, 60], [30, 80], [-30, 60], [-85, 80]]); c.strokeStyle = '#f4d21b'; c.beginPath(); c.moveTo(-30, -75); c.lineTo(-30, 60); c.moveTo(30, -55); c.lineTo(30, 80); c.stroke(); break;
    case 'play': P([[-38, -62], [-38, 62], [62, 0]]); break;
    case 'close': c.lineWidth = 22; c.beginPath(); c.moveTo(-50, -50); c.lineTo(50, 50); c.moveTo(50, -50); c.lineTo(-50, 50); c.stroke(); break;
    case 'speaker': P([[-70, -25], [-35, -25], [10, -65], [10, 65], [-35, 25], [-70, 25]]); c.lineWidth = 12; c.beginPath(); c.arc(15, 0, 40, -.9, .9); c.stroke(); c.beginPath(); c.arc(15, 0, 70, -.9, .9); c.stroke(); break;
    case 'mic': c.beginPath(); c.roundRect(-25, -80, 50, 95, 25); c.fill(); c.lineWidth = 11; c.beginPath(); c.arc(0, -10, 45, .1, Math.PI - .1); c.stroke(); c.fillRect(-6, 35, 12, 35); c.fillRect(-30, 66, 60, 12); break;
    case 'shovel': c.lineWidth = 14; c.beginPath(); c.moveTo(-60, -70); c.lineTo(20, 10); c.stroke(); c.beginPath(); c.moveTo(-80, -70); c.lineTo(-40, -70); c.stroke(); P([[5, 0], [45, -15], [80, 55], [55, 80], [-15, 45]]); break;
    case 'geiger': c.beginPath(); c.roundRect(-70, -50, 110, 110, 14); c.fill(); c.fillStyle = '#9fdc6a'; c.fillRect(-55, -36, 80, 42); c.fillStyle = col; c.lineWidth = 9; c.beginPath(); c.moveTo(40, 0); c.quadraticCurveTo(85, 10, 80, -60); c.stroke(); c.beginPath(); c.roundRect(60, -95, 34, 45, 8); c.fill(); c.lineWidth = 6; c.strokeStyle = col; c.beginPath(); c.moveTo(-40, -2); c.lineTo(5, -28); c.stroke(); break;
    case 'trefoil': for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 80, a - .52, a + .52); c.closePath(); c.fill(); } c.save(); c.globalCompositeOperation = 'destination-out'; circ(0, 0, 22); c.restore(); circ(0, 0, 14); break;
    case 'bunker': for (let i = 0; i < 4; i++) { c.fillStyle = ['#d83a2e', '#2f7fd8', '#33b04a', '#f2c318'][i]; const bx = (i % 2 ? 1 : -1) * 38, by = (i < 2 ? -1 : 1) * 38; if (i === 0) circ(bx, by, 30); else if (i === 1) c.fillRect(bx - 28, by - 28, 56, 56); else if (i === 2) P([[bx, by - 32], [bx + 32, by + 26], [bx - 32, by + 26]]); else { c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); } c.fill(); } } break;
    case 'firefly': c.fillStyle = '#f6e45a'; circ(20, 20, 30); c.fillStyle = col; c.beginPath(); c.ellipse(-20, -15, 32, 22, -.7, 0, 7); c.fill(); c.globalAlpha = .55; c.beginPath(); c.ellipse(-30, -50, 30, 16, -1.6, 0, 7); c.fill(); c.beginPath(); c.ellipse(5, -55, 30, 16, -1.1, 0, 7); c.fill(); c.globalAlpha = 1; for (const [a, b] of [[-55, 45], [70, -40], [60, 70]]) { c.fillStyle = '#f6e45a'; circ(a, b, 9); } break;
    case 'soup': c.beginPath(); c.moveTo(-80, -10); c.lineTo(80, -10); c.quadraticCurveTo(75, 75, 0, 75); c.quadraticCurveTo(-75, 75, -80, -10); c.fill(); c.fillRect(-95, -18, 190, 14); c.lineWidth = 9; for (const sx of [-35, 0, 35]) { c.beginPath(); c.moveTo(sx, -30); c.bezierCurveTo(sx - 15, -50, sx + 15, -65, sx, -88); c.stroke(); } break;
    case 'radio': c.lineWidth = 9; c.beginPath(); c.moveTo(-45, 85); c.lineTo(0, -60); c.lineTo(45, 85); c.moveTo(-30, 40); c.lineTo(30, 40); c.moveTo(-18, 0); c.lineTo(18, 0); c.stroke(); circ(0, -68, 12); for (const r of [35, 60]) { c.beginPath(); c.arc(0, -68, r, -2.4, -.75); c.stroke(); } break;
    case 'tent': P([[-90, 70], [0, -70], [90, 70]]); c.fillStyle = '#f4d21b'; P([[-22, 70], [0, 20], [22, 70]]); break;
    case 'star': c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 36 : 85, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); break;
    case 'lock': c.lineWidth = 16; c.beginPath(); c.arc(0, -20, 32, Math.PI, 0); c.lineTo(32, 10); c.moveTo(-32, 10); c.lineTo(-32, -20); c.stroke(); c.beginPath(); c.roundRect(-55, 5, 110, 80, 12); c.fill(); break;
    case 'person': circ(0, -55, 26); c.beginPath(); c.roundRect(-38, -22, 76, 80, 20); c.fill(); c.fillRect(-30, 40, 24, 50); c.fillRect(6, 40, 24, 50); break;
    case 'back': c.lineWidth = 20; c.beginPath(); c.moveTo(30, -60); c.lineTo(-35, 0); c.lineTo(30, 60); c.stroke(); break;
    case 'clock': c.lineWidth = 12; circ(0, 0, 70, false); c.beginPath(); c.moveTo(0, -45); c.lineTo(0, 0); c.lineTo(32, 18); c.stroke(); break;
  }
  c.restore();
}
// data-URL image of a pictogram (for HTML buttons)
export function iconURL(name, { size = 160, col = '#161616', bg = null, ring = null } = {}) {
  const k = [name, size, col, bg, ring].join('|'); if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
  if (ring) { c.fillStyle = ring; c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, 7); c.fill(); }
  if (bg) { c.fillStyle = bg; c.beginPath(); c.arc(size / 2, size / 2, size / 2 - (ring ? size * .06 : 0), 0, 7); c.fill(); }
  picto(c, name, size / 2, size / 2, size * .32, col);
  const u = cv.toDataURL(); cache.set(k, u); return u;
}
