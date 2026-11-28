// Play buttons must start every mini-game, including after exit/re-enter, storms, and chases.
// usage: node tools/play.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(500);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

const GAMES = [
  { id: 'geiger', x: 38.5, z: 81 },
  { id: 'bunker', x: -48, z: -28 },
  { id: 'firefly', x: -80, z: 80 },
  { id: 'soup', x: -15.5, z: 87.5 },
  { id: 'radio', x: 36, z: -30 },
];

async function offerAt(x, z) {
  await E(({ x, z }) => { window.__game.teleport(x, z, 0); window.__game.UI.fade(false); window.__game.pump(0.05); }, { x, z });
  await W(80);
  return E(() => ({ on: document.querySelector('#action').classList.contains('on'), icon: window.__game.UI._icon || document.querySelector('#action img')?.alt || document.querySelector('#action')?.dataset.icon || document.querySelector('#action')?.textContent }));
}

async function startViaButton(expectId, hunt) {
  const before = await E(() => document.querySelector('#action').classList.contains('on'));
  await E(() => { const a = document.querySelector('#action'); a.click(); });
  await W(450);
  return E((expectId) => {
    const g = window.__game.active;
    return { on: document.querySelector('#action').classList.contains('on'), id: g && g.id, huntOpen: !!(window.__game.hunt && window.__game.hunt.isOpen && window.__game.hunt.isOpen()), overlay: !!(document.querySelector('#overlay.on, .ov.on, #huntov.on, #huntboard.on') || (window.__game.hunt && window.__game.hunt.menuEl && window.__game.hunt.menuEl.classList.contains('on'))) };
  }, expectId);
}

async function exitGame() {
  await E(() => {
    const G = window.__game;
    if (G.active && G.active.stop) G.active.stop(G.ctx, true);
    if (G.hunt && G.hunt.closeMenu) G.hunt.closeMenu();
    G.UI.setExit(null); G.UI.clearAction(); G.UI.fade(false);
  });
  await W(450);
}

let allFirst = true, allAgain = true;
for (const g of GAMES) {
  const off = await offerAt(g.x, g.z);
  const offered = off.on;
  ok(`${g.id}: play button appears in range`, offered, JSON.stringify(off));
  const started = await startViaButton(g.id);
  const okStart = started.id === g.id;
  ok(`${g.id}: tapping play starts the game`, okStart, JSON.stringify(started));
  allFirst = allFirst && offered && okStart;
  await exitGame();
  const off2 = await offerAt(g.x, g.z);
  const started2 = await startViaButton(g.id);
  ok(`${g.id}: play still works after exit and re-enter`, off2.on && started2.id === g.id, JSON.stringify({ off2, started2 }));
  allAgain = allAgain && off2.on && started2.id === g.id;
  await exitGame();
}

// Hunt board
const hOff = await offerAt(-3.5, 83.5);
ok('hunt: magnifier play button appears at the board', hOff.on, JSON.stringify(hOff));
await E(() => document.querySelector('#action').click()); await W(450);
const hStart = await E(() => { const h = window.__game.hunt; return { on: !!h.on, open: h.isOpen(), found: h.found && h.found.size }; });
ok('hunt: tapping play starts the scavenger hunt', hStart.on, JSON.stringify(hStart));
await exitGame();
await offerAt(-3.5, 83.5);
await E(() => document.querySelector('#action').click()); await W(450);
const hAgain = await E(() => { const h = window.__game.hunt; return { on: !!h.on, open: h.isOpen() }; });
ok('hunt: play still works after walking up again (starts or opens the list)', hAgain.on || hAgain.open, JSON.stringify(hAgain));
await exitGame();

// After a storm and a chase, a play button still starts a game
await E(() => { window.__game.teleport(0, 80, 0); window.__game.danger.start('storm'); window.__game.danger.down(); });
{ const t0 = Date.now(); while (Date.now() - t0 < 4000 && (await E(() => document.querySelector('#fade').classList.contains('on')))) await W(150); }
await E(() => window.__game.UI.fade(false));
const afterStorm = await offerAt(38.5, 81);
await E(() => document.querySelector('#action').click()); await W(450);
const stormPlay = await E(() => window.__game.active && window.__game.active.id);
ok('play still starts Geiger after a storm wake', afterStorm.on && stormPlay === 'geiger', JSON.stringify({ afterStorm, stormPlay }));
await exitGame();

await E(() => { window.__game.danger.stop(); window.__game.teleport(-64, 22, 0); window.__game.danger.start('chase'); window.__game.danger.succeed(); const d = window.__game.danger; d.age = 6; d.update(0.2, window.__game.ctx); window.__game.UI.fade(false); });
await W(200);
const afterChase = await offerAt(-15.5, 87.5);
await E(() => document.querySelector('#action').click()); await W(450);
const chasePlay = await E(() => window.__game.active && window.__game.active.id);
ok('play still starts Soup after a chase', afterChase.on && chasePlay === 'soup', JSON.stringify({ afterChase, chasePlay }));
await exitGame();

ok('every play button works on first visit and after a re-enter', allFirst && allAgain);

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
