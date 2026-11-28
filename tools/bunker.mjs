// Bunker Buttons functional test with real taps. usage: node tools/bunker.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-tools/shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const B = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'bunker'); return { state: g.state, round: g.round, seq: g.seq, active: g.active, misses: g.misses }; });
const waitState = async (s, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const b = await B(); if (b.state === s) return b; await W(150); } return B(); };
const IDS = ['star', 'ring', 'triangle', 'heart'];
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger && (window.__game.danger.auto = false); });
// walk up -> approach line + play button
await E(() => window.__game.teleport(-48, -25, Math.PI)); await W(2500);
const ap = await E(() => [window.__game.ctx.Narrator.id, document.querySelector('#action').classList.contains('on')]);
ok('approach: spoken + play button', ap[0] === 'game_bunker' && ap[1], JSON.stringify(ap));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/9-bunker-outside.png` });
await E(() => document.querySelector('#action').click()); await W(600);
ok('tap play -> big button panel', await E(() => document.querySelector('#bunkerov').classList.contains('on')));
ok('intro narrated', (await E(() => window.__game.ctx.Narrator.id)) === 'bunker_intro');
let b = await waitState('show'); ok('pattern plays (lights + sounds)', b.state === 'show' && b.seq.length === 2, JSON.stringify(b));
if (process.env.SHOTS) { await W(400); await page.screenshot({ path: `${OUT}/10-bunker-panel.png` }); await page.screenshot({ path: `${OUT}/v13-bunker-panel.png` }); }
b = await waitState('input'); ok('then it is your turn (round 1 = 2 presses)', b.state === 'input', JSON.stringify(b));
// presses during the pattern are ignored; a wrong press -> gentle "watch again" and the same pattern replays
const wrong = IDS[(b.seq[0] + 1) % 4]; await page.click(`.bk-btn[data-id="${wrong}"]`, { force: true }); await W(500);
const w = await E(() => [window.__game.GAMES.find(g => g.id === 'bunker').state, window.__game.ctx.Narrator.id]);
ok('wrong button -> oops line, no game over', w[0] === 'oops' && w[1] === 'bunker_oops', JSON.stringify(w));
b = await waitState('input'); ok('pattern shown again, same length', b.seq.length === 2 && b.misses === 1, JSON.stringify(b));
// play all 4 short rounds with real taps
let rounds = 0;
for (let r = 0; r < 4; r++) {
  b = await waitState('input', 60000); if (b.state !== 'input') break;
  for (const k of b.seq) { await page.click(`.bk-btn[data-id="${IDS[k]}"]`, { force: true }); await W(330); }
  rounds++; await W(300);
}
const after = await E(() => { const g = window.__game.GAMES.find(g => g.id === 'bunker'); return [g.state, g.round, window.__game.ctx.points.score, window.__game.ctx.Narrator.id, document.querySelectorAll('.bk-lamps i.on').length]; });
ok('4 rounds (2,2,3,3) -> win + bunker_win line', rounds === 4 && after[0] === 'win' && after[3] === 'bunker_win' && after[4] === 4, JSON.stringify(after));
ok('points: 5 per round + 30 bonus = 50', after[2] === 50, JSON.stringify(after));
await W(3500);
if (process.env.SHOTS) { await E(() => window.__game.teleport(-46.2, -26.2, Math.PI + .9)); await W(2600); await page.screenshot({ path: `${OUT}/11-bunker-open.png` }); }
{ const t0 = Date.now(); while (Date.now() - t0 < 30000 && (await E(() => window.__game.GAMES.find(g => g.id === 'bunker').opening)) < .99) await W(300); }
const end = await E(() => { const g = window.__game.GAMES.find(g => g.id === 'bunker'); return [g.active, g.opening, document.querySelector('#bunkerov').classList.contains('on'), +g.door.position.x.toFixed(2)]; });
ok('door opens + game ends + panel closes', !end[0] && end[1] > .9 && !end[2] && end[3] < -1.4, JSON.stringify(end));
// play again: points only +10 now, exit button stops cleanly
await E(() => window.__game.teleport(-48, -25, Math.PI)); await W(800);
await E(() => window.__game.startGame('bunker')); await W(400);
const ag = await E(() => window.__game.ctx.Narrator.id);
await page.click('#exit', { force: true }); await W(600);
const ex = await E(() => [window.__game.GAMES.find(g => g.id === 'bunker').active, document.querySelector('#bunkerov').classList.contains('on'), window.__game.ctx.Narrator.id, window.__game.active]);
ok('replay intro is short; exit button stops cleanly', ag === 'bunker_again' && !ex[0] && !ex[1] && ex[2] === 'bunker_bye' && !ex[3], JSON.stringify([ag, ex]));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
