// Bold pictograms for non-readers, drawn on canvas (used on 3D signs and as HTML button images).
const cache = new Map();
export function picto(c, name, x, y, s, col = '#161616') {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const P = (pts) => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); c.fill(); };
  const circ = (cx, cy, r, fill = true) => { c.beginPath(); c.arc(cx, cy, r, 0, 7); fill ? c.fill() : c.stroke(); };
  switch (name) {
    case 'gasmask': c.beginPath(); c.ellipse(0, -5, 62, 72, 0, 0, 7); c.fill(); c.fillStyle = '#bfe3ea'; c.beginPath(); c.ellipse(0, -28, 44, 30, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 52, 30, 0, 7); c.fill(); c.fillStyle = '#7a7a52'; c.beginPath(); c.arc(0, 52, 22, 0, 7); c.fill(); c.fillStyle = col; c.lineWidth = 10; c.beginPath(); c.moveTo(-60, -20); c.lineTo(-92, -40); c.moveTo(60, -20); c.lineTo(92, -40); c.stroke(); break;
    case 'oxygen': c.beginPath(); c.roundRect(-30, -55, 60, 140, 26); c.fill(); c.fillRect(-10, -80, 20, 28); c.fillRect(-26, -86, 52, 12); c.fillStyle = '#fff'; c.font = '900 38px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('O₂', 0, 20); break;
    case 'gp5': c.beginPath(); c.ellipse(0, -5, 70, 82, 0, 0, 7); c.fill(); c.fillStyle = '#d9dfd0'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 30, -22, 22, 0, 7); c.fill(); } c.fillStyle = '#9aa38d'; c.beginPath(); c.roundRect(-26, 40, 52, 56, 10); c.fill(); c.fillStyle = col; for (let i = 0; i < 4; i++) c.fillRect(-26, 48 + i * 12, 52, 4); c.fillStyle = '#c8261e'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 6 : 14; c.lineTo(Math.cos(a) * r, -70 + Math.sin(a) * r); } c.fill(); break;
    case 'house': P([[-85, -5], [0, -80], [85, -5]]); c.fillRect(-60, -10, 120, 85); c.fillStyle = '#f4d21b'; c.fillRect(-18, 25, 36, 50); break;
    case 'moon': c.beginPath(); c.arc(0, 0, 70, 0, 7); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(32, -22, 62, 0, 7); c.fill(); c.restore(); for (const [x, y, r] of [[45, 40, 9], [70, -60, 6], [10, -75, 5]]) circ(x, y, r); break;
    case 'door': c.lineWidth = 12; c.strokeRect(-50, -85, 100, 170); P([[-38, -75], [30, -60], [30, 85], [-38, 75]]); c.fillStyle = '#f4d21b'; circ(16, 10, 8); break;
    case 'feet': for (const [x, y, r] of [[-30, 30, 0], [30, -30, 0]]) { c.beginPath(); c.ellipse(x, y + 10, 18, 30, 0, 0, 7); c.fill(); for (let k = 0; k < 4; k++) circ(x - 15 + k * 10, y - 28 - (k === 0 || k === 3 ? 0 : 5), 6); } break;
    case 'ring': c.lineWidth = 30; c.beginPath(); c.arc(0, 0, 62, 0, 7); c.stroke(); break;
    case 'triangle': P([[0, -78], [82, 66], [-82, 66]]); break;
    case 'net': c.lineWidth = 13; c.beginPath(); c.moveTo(-70, 80); c.lineTo(-5, 5); c.stroke(); c.lineWidth = 10; c.beginPath(); c.ellipse(28, -28, 46, 46, 0, 0, 7); c.stroke(); c.lineWidth = 4; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(28 + k * 17, -72); c.lineTo(28 + k * 17, 16); c.stroke(); c.beginPath(); c.moveTo(-16, -28 + k * 17); c.lineTo(72, -28 + k * 17); c.stroke(); } c.fillStyle = '#fff59a'; circ(62, -66, 13); break;
    case 'paw': c.beginPath(); c.ellipse(0, 38, 32, 26, 0, 0, 7); c.fill(); for (const [x, y, rx, ry] of [[-48, -10, 16, 22], [-18, -42, 15, 22], [18, -42, 15, 22], [48, -10, 16, 22]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); } break;
    case 'rookie': c.beginPath(); c.arc(0, 0, 78, 0, 7); c.fill(); c.fillStyle = '#f4efe3'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 18 : 40, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); break;
    case 'scout': c.beginPath(); c.arc(0, 0, 78, 0, 7); c.fill(); c.fillStyle = '#eaf6d8'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.fillStyle = col; P([[0, -52], [18, 8], [0, 48], [-18, 8]]); c.fillRect(-6, 8, 12, 44); break;
    case 'ranger': c.beginPath(); c.arc(0, 0, 78, 0, 7); c.fill(); c.fillStyle = '#d8e8ff'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.fillStyle = col; P([[0, -58], [16, -8], [52, -8], [22, 16], [34, 54], [0, 30], [-34, 54], [-22, 16], [-52, -8], [-16, -8]]); break;
    case 'chief': c.beginPath(); c.arc(0, 0, 78, 0, 7); c.fill(); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.fillStyle = col; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 44, a - .45, a + .45); c.closePath(); c.fill(); } c.save(); c.globalCompositeOperation = 'destination-out'; circ(0, 0, 14); c.restore(); circ(0, 0, 8); break;
    case 'hide': P([[-80, 55], [0, -80], [80, 55]]); c.fillRect(-70, 20, 140, 55); c.fillStyle = '#f4d21b'; c.fillRect(-22, 28, 44, 48); break;
    case 'carrot': c.fillStyle = '#e89020'; P([[-22, 80], [22, 80], [12, -20], [-12, -20]]); c.fillStyle = '#3fa84a'; for (const a of [-.5, 0, .5]) { c.save(); c.translate(0, -20); c.rotate(a); P([[-6, 0], [6, 0], [0, -70]]); c.restore(); } break;
    case 'tomato': c.fillStyle = '#d8392c'; circ(0, 12, 62); c.fillStyle = '#3fa84a'; P([[-8, -48], [8, -48], [4, -78], [-18, -62]]); P([[8, -48], [22, -70], [4, -78]]); circ(0, -44, 8); break;
    case 'cabbage': c.fillStyle = '#5fb84a'; circ(0, 8, 64); c.fillStyle = '#3d9a38'; c.beginPath(); c.ellipse(-8, 4, 36, 48, -.3, 0, 7); c.fill(); c.fillStyle = '#c6f08a'; c.beginPath(); c.ellipse(6, 0, 22, 30, .4, 0, 7); c.fill(); break;
    case 'onion': c.fillStyle = '#8a4aad'; c.beginPath(); c.ellipse(0, 14, 58, 62, 0, 0, 7); c.fill(); c.fillStyle = '#c48ae0'; c.beginPath(); c.ellipse(0, 8, 36, 40, 0, 0, 7); c.fill(); c.fillStyle = '#3fa84a'; P([[-8, -48], [8, -48], [0, -80]]); break;
    case 'potato': c.fillStyle = '#c9a06a'; c.beginPath(); c.ellipse(0, 4, 70, 54, .4, 0, 7); c.fill(); c.fillStyle = '#6b4a28'; for (const [x, y] of [[-20, -8], [16, 10], [8, -20], [-30, 16]]) circ(x, y, 6); break;
    case 'greens': c.fillStyle = '#2f8a3a'; for (const [a, x] of [[- .5, -20], [0, 0], [.5, 20]]) { c.save(); c.translate(x, 30); c.rotate(a); P([[-14, 0], [14, 0], [4, -110], [-4, -110]]); c.restore(); } c.fillStyle = '#7ed45a'; P([[-6, 20], [6, 20], [0, -70]]); break;
    case 'spoon': c.fillStyle = col; c.beginPath(); c.ellipse(0, -52, 28, 36, 0, 0, 7); c.fill(); c.fillRect(-10, -20, 20, 110); c.beginPath(); c.arc(0, 90, 12, 0, 7); c.fill(); break;
    case 'heart': c.beginPath(); c.moveTo(0, 78); c.bezierCurveTo(-110, 5, -80, -85, 0, -38); c.bezierCurveTo(80, -85, 110, 5, 0, 78); c.fill(); break;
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
    case 'cow': c.beginPath(); c.ellipse(0, 18, 70, 48, 0, 0, 7); c.fill(); circ(-48, -20, 28); c.fillStyle = '#f4efe3'; circ(-58, -28, 8); circ(-38, -28, 8); c.fillStyle = col; P([[-78, -36], [-70, -70], [-58, -36]]); P([[-38, -36], [-30, -70], [-18, -36]]); c.fillRect(-55, 55, 16, 30); c.fillRect(30, 55, 16, 30); c.fillStyle = '#2a1a10'; circ(-20, 8, 10); circ(24, 20, 12); break;
    case 'owl': circ(0, 8, 58); P([[-40, -40], [-55, -88], [-8, -48]]); P([[40, -40], [55, -88], [8, -48]]); c.fillStyle = '#f4efe3'; circ(-22, -6, 20); circ(22, -6, 20); c.fillStyle = col; circ(-22, -6, 8); circ(22, -6, 8); c.fillStyle = '#f4d21b'; P([[-10, 16], [10, 16], [0, 32]]); break;
    case 'dog': c.beginPath(); c.ellipse(8, 28, 50, 36, 0, 0, 7); c.fill(); circ(-40, -8, 28); P([[-62, -20], [-78, -70], [-40, -30]]); P([[-22, -20], [-8, -62], [-18, -24]]); c.fillStyle = '#f4efe3'; circ(-50, -12, 8); c.fillStyle = col; circ(-52, -4, 6); c.fillRect(-20, 50, 14, 32); c.fillRect(30, 50, 14, 32); c.beginPath(); c.ellipse(50, 20, 10, 22, .6, 0, 7); c.fill(); break;
    case 'frog': c.beginPath(); c.ellipse(0, 22, 62, 44, 0, 0, 7); c.fill(); circ(-28, -28, 24); circ(28, -28, 24); c.fillStyle = '#f4efe3'; circ(-28, -30, 14); circ(28, -30, 14); c.fillStyle = col; circ(-28, -30, 6); circ(28, -30, 6); c.beginPath(); c.ellipse(-55, 50, 22, 14, -.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(55, 50, 22, 14, .3, 0, 7); c.fill(); break;
    case 'tuneup': P([[0, -70], [62, 20], [22, 20], [22, 80], [-22, 80], [-22, 20], [-62, 20]]); break;
    case 'tunedn': P([[0, 70], [62, -20], [22, -20], [22, -80], [-22, -80], [-22, -20], [-62, -20]]); break;
    case 'tent': P([[-90, 70], [0, -70], [90, 70]]); c.fillStyle = '#f4d21b'; P([[-22, 70], [0, 20], [22, 70]]); break;
    case 'star': c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 36 : 85, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); break;
    case 'lock': c.lineWidth = 16; c.beginPath(); c.arc(0, -20, 32, Math.PI, 0); c.lineTo(32, 10); c.moveTo(-32, 10); c.lineTo(-32, -20); c.stroke(); c.beginPath(); c.roundRect(-55, 5, 110, 80, 12); c.fill(); break;
    case 'person': circ(0, -55, 26); c.beginPath(); c.roundRect(-38, -22, 76, 80, 20); c.fill(); c.fillRect(-30, 40, 24, 50); c.fillRect(6, 40, 24, 50); break;
    case 'back': c.lineWidth = 20; c.beginPath(); c.moveTo(30, -60); c.lineTo(-35, 0); c.lineTo(30, 60); c.stroke(); break;
    // ---- scavenger hunt ----
    case 'magnifier': c.lineWidth = 20; circ(-15, -15, 46, false); c.lineWidth = 28; c.beginPath(); c.moveTo(20, 20); c.lineTo(68, 68); c.stroke(); c.globalAlpha = .35; c.fillStyle = '#fff'; circ(-15, -15, 36); c.globalAlpha = 1; break;
    case 'bulb': circ(0, -22, 52); c.fillRect(-24, 22, 48, 26); c.lineWidth = 10; c.beginPath(); c.moveTo(-22, 60); c.lineTo(22, 60); c.moveTo(-14, 76); c.lineTo(14, 76); c.stroke();
      c.lineWidth = 9; for (const a of [-2.6, -2.0, -1.57, -1.1, -.5]) { c.beginPath(); c.moveTo(Math.cos(a) * 66, -22 + Math.sin(a) * 66); c.lineTo(Math.cos(a) * 86, -22 + Math.sin(a) * 86); c.stroke(); }
      c.fillStyle = '#fff'; c.globalAlpha = .7; c.beginPath(); c.arc(0, -22, 34, 3.6, 4.6); c.lineWidth = 9; c.strokeStyle = '#fff'; c.stroke(); c.globalAlpha = 1; break;
    case 'restart': { c.lineWidth = 20; c.beginPath(); c.arc(0, 0, 56, -.2, 4.75); c.stroke(); const a = 4.75, ex = Math.cos(a) * 56, ey = Math.sin(a) * 56, tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
      P([[ex + tx * 34, ey + ty * 34], [ex + nx * 28 - tx * 4, ey + ny * 28 - ty * 4], [ex - nx * 28 - tx * 4, ey - ny * 28 - ty * 4]]); break; }
    case 'check': c.lineWidth = 28; c.beginPath(); c.moveTo(-58, 0); c.lineTo(-16, 42); c.lineTo(60, -46); c.stroke(); break;
    case 'teddy': circ(-34, -66, 18); circ(34, -66, 18); circ(0, -36, 40); c.beginPath(); c.ellipse(0, 38, 46, 50, 0, 0, 7); c.fill(); circ(-52, 18, 19); circ(52, 18, 19); circ(-30, 82, 21); circ(30, 82, 21);
      c.fillStyle = '#e9c99a'; circ(0, -24, 16); c.beginPath(); c.ellipse(0, 42, 26, 30, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; circ(-15, -44, 7); circ(15, -44, 7); c.fillStyle = col; circ(-15, -44, 3.5); circ(15, -44, 3.5); circ(0, -30, 6); break;
    case 'truck': c.fillRect(-82, -8, 108, 30); c.beginPath(); c.roundRect(22, -48, 58, 70, 10); c.fill(); c.fillRect(-82, 18, 162, 16); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(34, -38, 36, 24, 5); c.fill();
      c.fillStyle = col; circ(-48, 42, 22); circ(48, 42, 22); c.fillStyle = '#fff'; circ(-48, 42, 8); circ(48, 42, 8); break;
    case 'flashlight': c.rotate(-.45); c.globalAlpha = .4; c.fillStyle = '#fff'; P([[58, -30], [105, -62], [105, 62], [58, 30]]); c.globalAlpha = 1; c.fillStyle = col; c.beginPath(); c.roundRect(-88, -20, 112, 40, 10); c.fill(); P([[22, -24], [58, -38], [58, 38], [22, 24]]);
      c.fillStyle = '#fff'; c.fillRect(52, -30, 8, 60); c.beginPath(); c.roundRect(-40, -8, 22, 16, 4); c.fill(); break;
    case 'canteen': c.lineWidth = 9; c.beginPath(); c.moveTo(-50, -20); c.quadraticCurveTo(0, -120, 50, -20); c.stroke(); circ(0, 18, 62); c.fillRect(-15, -66, 30, 24); c.fillStyle = '#fff'; c.globalAlpha = .5; c.lineWidth = 8; c.strokeStyle = '#fff'; circ(0, 18, 46, false); c.globalAlpha = 1; break;
    case 'battery': c.beginPath(); c.roundRect(-42, -58, 84, 136, 14); c.fill(); c.fillRect(-30, -78, 20, 22); c.fillRect(10, -78, 20, 22); c.fillStyle = '#fff'; P([[8, -40], [-22, 12], [-2, 12], [-10, 56], [22, 0], [2, 0]]); break;
    case 'filter': c.fillRect(-26, -78, 52, 30); c.beginPath(); c.roundRect(-54, -52, 108, 128, 18); c.fill(); c.fillStyle = '#fff'; c.globalAlpha = .75;
      for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) circ(i * 18, 12 + j * 22, 6); c.globalAlpha = 1; c.lineWidth = 6; c.strokeStyle = '#fff'; for (const y of [-64, -56]) { c.beginPath(); c.moveTo(-26, y); c.lineTo(26, y); c.stroke(); } break;
    case 'robot': c.lineWidth = 8; c.beginPath(); c.moveTo(0, -78); c.lineTo(0, -96); c.stroke(); circ(0, -98, 9); c.beginPath(); c.roundRect(-36, -78, 72, 52, 10); c.fill(); c.beginPath(); c.roundRect(-46, -18, 92, 68, 10); c.fill();
      c.fillRect(-72, -12, 20, 50); c.fillRect(52, -12, 20, 50); c.fillRect(-34, 52, 24, 38); c.fillRect(10, 52, 24, 38); c.fillStyle = '#fff'; circ(-16, -54, 10); circ(16, -54, 10); c.fillRect(-18, -38, 36, 6);
      c.fillStyle = '#ff5a3a'; circ(-14, 10, 7); c.fillStyle = '#9fdc6a'; circ(8, 10, 7); c.fillStyle = '#f2c318'; circ(28, 10, 7); break;
    case 'apple': c.beginPath(); c.arc(0, 10, 58, 0, 7); c.fill(); c.lineWidth = 9; c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(18, -70, 8, -86); c.stroke(); c.fillStyle = '#2f8a3a'; c.beginPath(); c.ellipse(22, -50, 22, 10, .5, 0, 7); c.fill(); break;
    case 'cookie': circ(0, 0, 70); c.fillStyle = '#6b3a18'; for (const [x, y, r] of [[-22, -10, 10], [18, 8, 12], [-6, 28, 8], [28, -24, 9], [-30, 20, 7], [8, -32, 8]]) circ(x, y, r); break;
    case 'sandwich': P([[-82, 8], [0, -78], [82, 8], [82, 52], [-82, 52]]); c.fillStyle = '#fff'; c.fillRect(-68, 4, 136, 10); c.fillRect(-64, 20, 128, 8); c.fillRect(-72, 36, 144, 10); break;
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
