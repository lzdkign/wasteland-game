// Geiger Hunt counting test. usage: node tools/geiger.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-game-shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const G = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'geiger'); return { state: g.state, found: g.found, want: g.want, amount: g.amount, active: g.active, misses: g.misses, narr: window.__game.ctx.Narrator.id, pts: window.__game.ctx.points.score, mission: window.__game.ranks.missions.has('geiger'), stars: window.__game.ctx.save.stars || 0, ov: document.querySelector('#gcountov').classList.contains('on'), pips: document.querySelectorAll('#geiger .gc-found b.got').length }; });
const waitState = async (s, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const b = await G(); if (b.state === s) return b; await W(150); } return G(); };

await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); if (window.__game.ranks) { window.__game.ranks.missions.clear(); window.__game.ranks.idx = 0; window.__game.ranks.persist && window.__game.ranks.persist(); } window.__game.ctx.save.stars = 0; window.__game.ctx.Narrator.stop(); window.__game.danger && (window.__game.danger.auto = false); });
await E(() => window.__game.teleport(38.5, 83, 0)); await W(2500);
const ap = await E(() => [window.__game.ctx.Narrator.id, document.querySelector('#action').classList.contains('on')]);
ok('approach: spoken + play button', ap[0] === 'game_geiger' && ap[1], JSON.stringify(ap));
await E(() => document.querySelector('#action').click()); await W(600);
ok('tap play -> geiger HUD + intro', await E(() => document.querySelector('#geiger').classList.contains('on')) && (await G()).narr === 'geiger_intro');
// dig under the explorer
await E(() => { const g = window.__game.GAMES.find(g => g.id === 'geiger'); g.forceDig(window.__game.ctx); });
let b = await waitState('count', 15000);
ok('dig on the crate -> count the stars', b.state === 'count' && b.ov && b.want >= 1 && b.want <= 5, JSON.stringify(b));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-geiger-count.png` });
const nums = await E(() => [...document.querySelectorAll('#gcountov .nb')].map(el => +el.dataset.n));
const wrong = nums.find(n => n !== b.want);
ok('3 number choices', nums.length === 3 && nums.includes(b.want) && b.want >= 1 && b.want <= 5, JSON.stringify({ nums, want: b.want }));
await page.click(`#gcountov .nb[data-n="${wrong}"]`, { force: true }); await W(400);
const w = await G();
ok('wrong number -> oops, no game over', w.narr === 'geiger_oops' && w.active && w.found === 0 && w.state === 'count', JSON.stringify(w));
await page.click(`#gcountov .nb[data-n="${b.want}"]`, { force: true }); await W(500);
b = await G();
ok('right number -> one crate counted', b.found === 1 && b.pips === 1 && b.pts === 5, JSON.stringify(b));
// two more crates
for (let r = 0; r < 2; r++) {
  b = await waitState('hunt', 20000);
  await E(() => { const g = window.__game.GAMES.find(g => g.id === 'geiger'); g.forceDig(window.__game.ctx); });
  b = await waitState('count', 15000);
  if (b.state !== 'count') break;
  await page.click(`#gcountov .nb[data-n="${b.want}"]`, { force: true }); await W(400);
}
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await G()).state !== 'win') await W(200); }
const mid = await G();
ok('3 counts -> win, 5+5+5+15=30, mission + star', mid.state === 'win' && mid.pts === 30 && mid.mission && mid.stars >= 1 && mid.found === 3, JSON.stringify(mid));
{ const t0 = Date.now(); while (Date.now() - t0 < 12000 && (await G()).narr !== 'geiger_win') await W(200); }
ok('win line plays', (await G()).narr === 'geiger_win');
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await G()).active) await W(300); }
const end = await G();
ok('game ends + overlay closes', !end.active && !end.ov, JSON.stringify(end));
await E(() => window.__game.teleport(38.5, 83, 0)); await W(400);
await E(() => window.__game.startGame('geiger')); await W(700);
const ag = await E(() => window.__game.ctx.Narrator.id);
ok('replay intro is short', ag === 'geiger_again', ag);
await page.click('#exit', { force: true }); await W(700);
const ex = await G();
const bye = await E(() => window.__game.ctx.Narrator.id);
ok('exit button stops cleanly', !ex.active && !ex.ov && bye === 'geiger_bye' && !(await E(() => window.__game.active)), JSON.stringify([ex, bye]));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
