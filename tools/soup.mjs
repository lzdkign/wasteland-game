// Feel-Better Soup letter-sound / letter-match test with real letter taps. usage: node tools/soup.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-game-shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const S = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'soup'); return { state: g.state, round: g.round, want: g.wantLetter, kind: g.kind, active: g.active, misses: g.misses, narr: window.__game.ctx.Narrator.id, pts: window.__game.ctx.points.score, mission: window.__game.ranks.missions.has('soup'), ov: document.querySelector('#soupov').classList.contains('on'), pips: document.querySelectorAll('#soupov .sp-pips i.on').length, stir: document.querySelector('#soupov').classList.contains('stir'), nbtn: document.querySelectorAll('#soupov .let-btn').length }; });
const waitState = async (s, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const b = await S(); if (b.state === s) return b; await W(150); } return S(); };
const spell = async (word) => {
  for (const L of word) {
    await page.click(`.let-btn[data-letter="${L}"]`, { force: true }); await W(280);
  }
};

await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); if (window.__game.ranks) { window.__game.ranks.missions.clear(); window.__game.ranks.idx = 0; window.__game.ranks.persist && window.__game.ranks.persist(); } window.__game.ctx.Narrator.stop(); window.__game.danger && (window.__game.danger.auto = false); });
await E(() => window.__game.teleport(-15.5, 85, 0)); await W(2500);
const ap = await E(() => [window.__game.ctx.Narrator.id, document.querySelector('#action').classList.contains('on')]);
ok('approach: spoken + play button', ap[0] === 'game_soup' && ap[1], JSON.stringify(ap));
await E(() => document.querySelector('#action').click()); await W(600);
ok('tap play -> letter panel', await E(() => document.querySelector('#soupov').classList.contains('on')));
ok('intro narrated', (await E(() => window.__game.ctx.Narrator.id)) === 'soup_intro');
let b = await waitState('input'); ok('medic asks a letter sound or a letter match', b.state === 'input' && b.want && b.want.length === 1 && b.nbtn === 3, JSON.stringify(b));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-soup-letter.png` });
// wrong letter is forgiven, progress stays
const letters = await E(() => [...document.querySelectorAll('#soupov .let-btn')].map(el => el.dataset.letter));
const wrong = letters.find(L => L !== b.want);
ok('wrong letter is on the board', !!wrong, JSON.stringify({ letters, next: b.next, wrong }));
await page.click(`.let-btn[data-letter="${wrong}"]`, { force: true }); await W(400);
const w = await S();
ok('wrong letter -> oops line, no game over', (w.state === 'oops' || w.state === 'input') && w.narr === 'soup_oops' && w.active && w.round === 0, JSON.stringify(w));
b = await waitState('input'); ok('same letter asked again', b.state === 'input' && b.misses === 1 && b.want, JSON.stringify(b));
// three letter taps, then stir
for (let r = 0; r < 3; r++) {
  b = await waitState('input', 30000); if (b.state !== 'input') break;
  await page.click(`.let-btn[data-letter="${b.want}"]`, { force: true }); await W(280);
}
b = await waitState('stir', 30000);
ok('3 letters in the pot -> stir the spoon', b.state === 'stir' && b.round === 3 && b.pips === 3 && b.stir, JSON.stringify(b));
await page.click('.sp-stir', { force: true }); await W(400);
const mid = await S();
ok('points: 5 per letter + 30 bonus = 45, counts as a mission', mid.state === 'win' && mid.pts === 45 && mid.mission, JSON.stringify(mid));
{ const t0 = Date.now(); let a; while (Date.now() - t0 < 12000) { a = await S(); if (a.narr === 'soup_win') break; await W(200); } }
const after = await S();
ok('stir -> win + soup_win line', after.state === 'win' && after.narr === 'soup_win', JSON.stringify(after));
if (process.env.SHOTS) { await W(800); await page.screenshot({ path: `${OUT}/v13-soup-win.png` }); }
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await S()).active) await W(300); }
const end = await S();
ok('game ends + panel closes', !end.active && !end.ov, JSON.stringify(end));
await E(() => window.__game.teleport(-15.5, 85, 0)); await W(400);
await E(() => window.__game.startGame('soup')); await W(400);
const ag = await E(() => window.__game.ctx.Narrator.id);
await page.click('#exit', { force: true }); await W(600);
const ex = await S();
const bye = await E(() => window.__game.ctx.Narrator.id);
ok('replay intro is short; exit button stops cleanly', ag === 'soup_again' && !ex.active && !ex.ov && bye === 'soup_bye' && !(await E(() => window.__game.active)), JSON.stringify([ag, ex, bye]));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
