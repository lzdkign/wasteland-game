// Firefly Meadow count-and-add test with real taps. usage: node tools/firefly.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-game-shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const F = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'); return { state: g.state, count: g.count, burst: g.burst, q: g.q, want: g.want, active: g.active, live: g.bugs.filter(b => b.alive && b.fade > .5).length, hinted: !!g.hinted, ring: g.ring.visible, narr: window.__game.ctx.Narrator.id, pts: window.__game.ctx.points.score, mission: window.__game.ranks && window.__game.ranks.missions.has('firefly'), num: document.querySelector('#ffnum') && document.querySelector('#ffnum').classList.contains('on') }; });
const target = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'); const W = innerWidth, H = innerHeight;
  for (const b of g.bugs) { if (!b.alive || b.fade < .6) continue; const s = g.screen(b.s.position); if (s.front && s.x > W * .2 && s.x < W * .78 && s.y > H * .28 && s.y < H * .8) return s; } return null; });
const tapBug = async () => { for (let k = 0; k < 40; k++) { const s = await target(); if (s) { await page.mouse.click(s.x, s.y); return true; } await W(250); } return false; };
const waitState = async (s, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const b = await F(); if (b.state === s) return b; await W(150); } return F(); };
const catchUntilAsk = async () => {
  for (let i = 0; i < 16; i++) {
    const f = await F(); if (f.state === 'ask' || f.state === 'win') return f;
    if (f.state === 'play') await tapBug();
    await W(500);
  }
  return waitState('ask', 20000);
};

await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); if (window.__game.ranks) { window.__game.ranks.missions.clear(); window.__game.ranks.idx = 0; window.__game.ranks.persist && window.__game.ranks.persist(); } window.__game.ctx.Narrator.stop(); window.__game.danger && (window.__game.danger.auto = false); });
await E(() => window.__game.teleport(-80, 83.5, -2.66)); await W(2500);
const ap = await E(() => [window.__game.ctx.Narrator.id, document.querySelector('#action').classList.contains('on')]);
ok('approach: spoken + play button', ap[0] === 'game_firefly' && ap[1], JSON.stringify(ap));
await E(() => document.querySelector('#action').click()); await W(700);
let f = await F(); ok('tap play -> jar HUD + intro + net button', f.active && f.narr === 'ff_intro' && await E(() => document.querySelector('#ffov').classList.contains('on') && !!document.querySelector('#action.on')), JSON.stringify(f));
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (f = await F()).state !== 'play') await W(200); }
{ const t0 = Date.now(); while (Date.now() - t0 < 15000 && (await F()).live < 6) await W(300); } await W(1500); f = await F(); console.log('fps', await E(() => window.__fps)); ok('dusk falls, fireflies come out', f.state === 'play' && f.live >= 6 && await E(() => window.__game.GAMES.find(g => g.id === 'firefly').dusk > .5), JSON.stringify(f));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-firefly-play.png` });
const empty = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'); const pts = g.bugs.filter(b => b.alive).map(b => g.screen(b.s.position));
  for (let y = 110; y < innerHeight * .75; y += 20) for (let x = innerWidth * .2; x < innerWidth * .75; x += 20) if (pts.every(p => !p.front || Math.hypot(p.x - x, p.y - y) > 95)) return { x, y }; return null; });
let nE = 0; for (let i = 0; i < 3; i++) { const e = await empty(); if (e) { nE++; await page.mouse.click(e.x, e.y); } await W(300); } console.log('empty taps', nE);
f = await F(); ok('3 misses -> "almost" line + helper firefly with ring', f.narr === 'ff_miss' && f.hinted && f.ring && f.count === 0, JSON.stringify(f));
const before = (await F()).pts; ok('tap a firefly (real tap)', await tapBug());
let heard = false;
for (let i = 0; i < 25; i++) { f = await F(); if (f.narr === 'ff_n1') { heard = true; break; } if (f.count >= 1 && i > 8) break; await W(60); }
await W(700);
f = await F(); ok('caught: count 1, George counts, +2 stars, jar dot lit', f.count === 1 && (heard || f.narr === 'ff_n1') && f.pts === before + 2 && await E(() => document.querySelectorAll('#ffov .d.on').length === 1 && document.querySelector('#ffov .ff-n').textContent === '1'), JSON.stringify({ ...f, heard }));
// idle hint while still catching the first pair
await E(() => window.__game.ctx.Narrator.stop()); await W(12500);
f = await F(); ok('idle -> hint line + firefly comes to you', f.narr === 'ff_hint' && f.hinted, JSON.stringify(f));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-firefly-hint.png` });
// net button can catch the next one
await E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'); g.callOne(); });
{ const t0 = Date.now(); while (Date.now() - t0 < 15000 && !(await E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'), h = window.__game.ctx.hero.pos, b = g.hinted; return b && b.fade > .5 && Math.hypot(b.s.position.x - h.x, b.s.position.z - h.z) < 3; }))) await W(300); }
await E(() => document.querySelector('#action').click()); await W(700);
f = await F();
ok('walk close + net button catches another', f.count === 2, JSON.stringify(f));
f = await catchUntilAsk();
ok('then count how many you caught: tap 3', f.state === 'ask' && f.want === 3 && f.count === 3 && f.num, JSON.stringify(f));
const nopts = await E(() => [...document.querySelectorAll('#ffnum .nb')].map(el => +el.dataset.n));
ok('3 big number choices', nopts.length === 3 && nopts.includes(3), JSON.stringify(nopts));
if (process.env.SHOTS) { await W(1800); await page.screenshot({ path: `${OUT}/v13-firefly-count.png` }); }
const wrongN = nopts.find(n => n !== 3);
await page.click(`#ffnum .nb[data-n="${wrongN}"]`, { force: true }); await W(400);
const w = await F();
ok('wrong number -> oops, no game over', w.narr === 'ff_oops' && w.active && w.state === 'ask', JSON.stringify(w));
await page.click('#ffnum .nb[data-n="3"]', { force: true }); await W(900);
for (let q = 1; q < 3; q++) {
  f = await catchUntilAsk();
  ok(`question ${q + 1}: pictures and tap ${f.want}`, f.state === 'ask' && f.want > 0 && f.num, JSON.stringify(f));
  if (process.env.SHOTS && q === 1) { await W(400); await page.screenshot({ path: `${OUT}/v13-firefly-add.png` }); }
  const opts = await E(() => [...document.querySelectorAll('#ffnum .nb')].map(el => +el.dataset.n));
  ok(`question ${q + 1} has 3 choices including the answer`, opts.length === 3 && opts.includes(f.want), JSON.stringify(opts));
  await page.click(`#ffnum .nb[data-n="${f.want}"]`, { force: true }); await W(900);
}
{ const t0 = Date.now(); while (Date.now() - t0 < 15000 && (await F()).state !== 'win') await W(200); }
f = await F();
ok('three questions done -> win', f.state === 'win' && f.q === 3, JSON.stringify(f));
await W(1500); f = await F();
ok('win line + 2 per fly + 5 per question + 20 bonus, mission', f.narr === 'ff_win' && f.mission && f.pts >= 35, JSON.stringify(f));
if (process.env.SHOTS) await E(() => window.__game.teleport(-82, 80.3, -2.6)); await W(4500); if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-firefly-release.png` });
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await F()).active) await W(300); }
const end = await E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'); return [g.active, document.querySelector('#ffov').classList.contains('on'), g.marker.sign.visible, window.__game.ctx.controls.onTap, !!g.handNet]; });
ok('fireflies set free, game ends cleanly', !end[0] && !end[1] && end[2] && !end[3] && !end[4], JSON.stringify(end));
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && await E(() => window.__game.GAMES.find(g => g.id === 'firefly').dusk >= .2)) await W(300); } ok('daylight returns', await E(() => window.__game.GAMES.find(g => g.id === 'firefly').dusk < .2));
await E(() => window.__game.startGame('firefly')); await W(400);
const ag = await E(() => window.__game.ctx.Narrator.id);
await page.click('#exit', { force: true }); await W(500);
const ex = await E(() => { const g = window.__game.GAMES.find(g => g.id === 'firefly'); return [g.active, document.querySelector('#ffov').classList.contains('on'), window.__game.ctx.Narrator.id, window.__game.active, window.__game.ctx.controls.onTap]; });
ok('replay intro is short; exit button stops cleanly', ag === 'ff_again' && !ex[0] && !ex[1] && ex[2] === 'ff_bye' && !ex[3] && !ex[4], JSON.stringify([ag, ex]));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
