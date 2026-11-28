// Radio Tower Echo first-letter test with real taps. usage: node tools/radio.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-game-shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const R = () => E(() => { const g = window.__game.GAMES.find(g => g.id === 'radio'); return { state: g.state, round: g.round, want: g.want, wantLetter: g.wantLetter, station: g.station, target: g.target, locked: g.locked, active: g.active, misses: g.misses, narr: window.__game.ctx.Narrator.id, pts: window.__game.ctx.points.score, mission: window.__game.ranks.missions.has('radio'), ov: document.querySelector('#radioov').classList.contains('on'), pips: document.querySelectorAll('#radioov .rd-pips i.on').length }; });
const waitState = async (s, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const b = await R(); if (b.state === s) return b; await W(150); } return R(); };
const tuneIn = async () => {
  let b = await waitState('tune', 30000); if (b.state !== 'tune') return b;
  const wrong = b.target > b.station ? '.rd-down' : '.rd-up';
  const canWrong = (b.target > b.station && b.station > 0) || (b.target < b.station && b.station < 4);
  if (canWrong) { await page.click(wrong, { force: true }); await W(200); }
  for (let i = 0; i < 8; i++) {
    b = await R(); if (b.locked || b.state === 'guess') return b;
    const sel = b.target > b.station ? '.rd-up' : '.rd-down';
    await page.click(sel, { force: true }); await W(220);
  }
  return R();
};

await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); if (window.__game.ranks) { window.__game.ranks.missions.clear(); window.__game.ranks.idx = 0; window.__game.ranks.persist && window.__game.ranks.persist(); } window.__game.ctx.Narrator.stop(); window.__game.danger && (window.__game.danger.auto = false); });
await E(() => window.__game.teleport(36, -27, Math.PI)); await W(2500);
const ap = await E(() => [window.__game.ctx.Narrator.id, document.querySelector('#action').classList.contains('on')]);
ok('approach: spoken + play button', ap[0] === 'game_radio' && ap[1], JSON.stringify(ap));
await E(() => document.querySelector('#action').click()); await W(600);
ok('tap play -> radio panel', await E(() => document.querySelector('#radioov').classList.contains('on')));
ok('intro narrated', (await E(() => window.__game.ctx.Narrator.id)) === 'radio_intro');
let b = await waitState('tune'); ok('time to tune the knob', b.state === 'tune' && b.want >= 0 && !b.locked, JSON.stringify(b));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-radio-tune.png` });
const before = b.station, tgt = b.target;
b = await tuneIn();
ok('turning the knob until the sound is clear', b.locked && (b.state === 'guess' || b.state === 'tune') && b.station === b.target, JSON.stringify({ before, tgt, ...b }));
b = await waitState('guess', 20000);
ok('then tap the first letter of the word', b.state === 'guess' && b.locked && b.wantLetter, JSON.stringify(b));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-radio-letter.png` });
ok('animal picture is showing', await E(() => document.querySelector('#radioov .rd-pic').classList.contains('on') && !!document.querySelector('#radioov .rd-pic img').src));
const rletters = await E(() => [...document.querySelectorAll('#radioov .let-btn')].map(el => el.dataset.letter));
ok('2-3 letter choices', rletters.length >= 2 && rletters.length <= 3 && rletters.includes(b.wantLetter), JSON.stringify(rletters));
const wrong = rletters.find(L => L !== b.wantLetter);
await page.click(`#radioov .let-btn[data-letter="${wrong}"]`, { force: true }); await W(400);
const w = await R();
ok('wrong letter -> oops line, no game over', (w.state === 'oops' || w.state === 'guess') && w.narr === 'radio_oops' && w.active && w.round === 0, JSON.stringify(w));
b = await waitState('guess', 20000);
ok('asked to listen again', b.state === 'guess' && b.misses >= 1, JSON.stringify(b));
await page.click(`#radioov .let-btn[data-letter="${b.wantLetter}"]`, { force: true }); await W(400);
for (let r = 0; r < 2; r++) {
  b = await tuneIn();
  b = await waitState('guess', 20000); if (b.state !== 'guess') break;
  await page.click(`#radioov .let-btn[data-letter="${b.wantLetter}"]`, { force: true }); await W(280);
}
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await R()).state !== 'win') await W(200); }
const mid = await R();
ok('points: 10 per word + 20 bonus = 50, counts as a mission', mid.state === 'win' && mid.pts === 50 && mid.mission && mid.pips === 3, JSON.stringify(mid));
{ const t0 = Date.now(); while (Date.now() - t0 < 12000 && (await R()).narr !== 'radio_win') await W(200); }
const after = await R();
ok('win line plays', after.narr === 'radio_win', JSON.stringify(after));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/v13-radio-win.png` });
{ const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await R()).active) await W(300); }
const end = await R();
ok('game ends + panel closes', !end.active && !end.ov, JSON.stringify(end));
await E(() => window.__game.teleport(36, -27, Math.PI)); await W(400);
await E(() => window.__game.startGame('radio')); await W(400);
const ag = await E(() => window.__game.ctx.Narrator.id);
await page.click('#exit', { force: true }); await W(600);
const ex = await R();
const bye = await E(() => window.__game.ctx.Narrator.id);
ok('replay intro is short; exit button stops cleanly', ag === 'radio_again' && !ex.active && !ex.ov && bye === 'radio_bye' && !(await E(() => window.__game.active)), JSON.stringify([ag, ex, bye]));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
