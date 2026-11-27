// Scavenger hunt functional test (real taps where it matters) + screenshots. usage: node tools/hunt.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-tools/shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
async function boot() { await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900); }
await boot();
await E(() => localStorage.removeItem('wasteland.v1'));
// every hiding spot is reachable: not inside a building/prop and in the intended zone
const spots = await E(() => window.__game.hunt.ITEMS.map(it => ({ id: it.id, level: it.level, zone: it.zone })));
console.log('items', JSON.stringify(spots));
const blocked = await E(() => { const H = window.__game.hunt, out = []; for (const it of H.ITEMS) { const p = { x: it.x, y: 0, z: it.z }; window.__game.ctx.world.collide(p, .45, { x: it.x, z: it.z }); const m = Math.hypot(p.x - it.x, p.z - it.z); if (m > .05) out.push([it.id, +m.toFixed(2)]); } return out; });
ok('hiding spots not inside obstacles', blocked.length === 0, JSON.stringify(blocked));
// start from the menu button
await page.click('#huntbtn', { force: true }); await W(700);
ok('hunt starts from menu button', await E(() => window.__game.hunt.on && document.body.classList.contains('hunting')));
ok('intro narrated', (await E(() => window.__game.ctx.Narrator.id)) === 'hunt_intro', await E(() => window.__game.ctx.Narrator.id));
ok('checklist shows 7 pictures', (await E(() => document.querySelectorAll('#huntbar b').length)) === 7);
ok('hint button visible', await E(() => getComputedStyle(document.querySelector('#hintbtn')).display !== 'none'));
if (process.env.SHOTS) { await E(() => window.__game.teleport(-12.5, 99.5, 2.6)); await W(2500); await page.screenshot({ path: `${OUT}/5-hunt-checklist.png` }); }
// progressive hints for the nearest reachable item (teddy, from camp)
await E(() => window.__game.teleport(1.5, 87, 0)); await W(300);
const h1 = await E(() => { const l = window.__game.hunt.hint(false); return [l, window.__game.hunt.target.id, window.__game.ctx.Narrator.id]; });
ok('hint 1 vague for nearest item', h1[0] === 1 && h1[2] === 'hunt_h1_' + h1[1], JSON.stringify(h1));
await page.click('#hintbtn', { force: true }); await W(300);
const h2 = await E(() => [window.__game.hunt.hints[window.__game.hunt.target.id], window.__game.ctx.Narrator.id, window.__game.hunt.beepUntil > window.__game.hunt.t]);
ok('hint 2 specific + beeps (tap)', h2[0] === 2 && /hunt_h2_/.test(h2[1]) && h2[2], JSON.stringify(h2));
await page.click('#hintbtn', { force: true }); await W(1500);
const h3 = await E(() => [window.__game.hunt.hints[window.__game.hunt.target.id], window.__game.ctx.Narrator.id, window.__game.hunt.arrow.visible, document.querySelector('#hintchip').classList.contains('on'), document.querySelector('#hintchip .txt').textContent]);
ok('hint 3 arrow + chip', h3[0] === 3 && h3[1] === 'hunt_arrow' && h3[2] && h3[3], JSON.stringify(h3));
if (process.env.SHOTS) { await E(() => { window.__game.teleport(-6, 90, -1.2); }); await W(2200); await page.screenshot({ path: `${OUT}/6-hunt-hint-arrow.png` }); }
// walking onto it picks it up
await E(() => { const it = window.__game.hunt.target; window.__game.teleport(it.x + .6, it.z + .6, 0); }); await W(1500);
const f1 = await E(() => [window.__game.hunt.found.size, window.__game.ctx.Narrator.id, document.querySelector('#huntbar b.got') && document.querySelector('#huntbar b.got').dataset.id]);
ok('pick up + found line + checklist tick', f1[0] === 1 && /hunt_found_/.test(f1[1]) && !!f1[2], JSON.stringify(f1));
// suit gating: from camp in Level D, the robot hint names the suit
const g = await E(() => { const H = window.__game.hunt; H.target = H.ITEMS.find(i => i.id === 'robot'); window.__game.wear('D'); window.__game.teleport(1.5, 87, 0); window.__game.ctx.Narrator.stop(); H.hints.robot = 0; H.hint(false); const q = window.__game.ctx.Narrator.queue.map(x => x.id); return [window.__game.ctx.Narrator.id, q, document.querySelector('#hintchip .txt').textContent]; });
ok('deep item hint names the suit', g[1].includes('hunt_need_A') && /Level A/.test(g[2]), JSON.stringify(g));
const wp = await E(() => { const H = window.__game.hunt, it = H.ITEMS.find(i => i.id === 'robot'); const a = H.waypoint(it); window.__game.wear('A'); window.__game.teleport(0, 70, 3.14); const b = H.waypoint(it); window.__game.teleport(0, 15, 3.14); const c = H.waypoint(it); return [a, b, c].map(w => [+w.x.toFixed(1), +w.z.toFixed(1)]); });
ok('arrow waypoints: A closet -> A gate -> out of the B area', Math.hypot(wp[0][0] - 71.5, wp[0][1] - 58) < 2 && Math.abs(wp[1][0] - 64) < .5 && wp[1][1] > 52 && wp[2][0] === 0 && wp[2][1] > 24 && wp[2][1] < 30, JSON.stringify(wp));
// auto hint when stuck
await E(() => { const H = window.__game.hunt; H.target = null; window.__game.wear('D'); window.__game.teleport(1.5, 87, 0); window.__game.ctx.Narrator.stop(); H.sinceFound = 80; H.sinceHint = 999; });
await W(1200);
ok('automatic hint after a long time without finding', await E(() => window.__game.ctx.Narrator.id === 'hunt_auto' || window.__game.ctx.Narrator.queue.some(q => /hunt_h/.test(q.id))), await E(() => window.__game.ctx.Narrator.id));
await E(() => window.__game.ctx.Narrator.stop()); await W(1500);
ok('no repeat auto hint inside cooldown', await E(() => window.__game.ctx.Narrator.id !== 'hunt_auto'));
await E(() => { const H = window.__game.hunt; window.__game.ctx.Narrator.stop(); H.sinceFound = 40; H.sinceHint = 999; H.idle = 30; }); await W(800);
ok('automatic hint when idle', await E(() => window.__game.ctx.Narrator.id === 'hunt_auto'));
// progress saved; reload restores it
await E(() => { const H = window.__game.hunt; const it = H.ITEMS.find(i => i.id === 'flashlight'); window.__game.teleport(it.x + .5, it.z + .5, 0); }); await W(1500);
const saved = await E(() => JSON.parse(localStorage.getItem('wasteland.v1')).hunt);
ok('progress saved in localStorage', saved.on && saved.found.length === 2, JSON.stringify(saved));
await boot();
ok('progress restored after reload', await E(() => window.__game.hunt.on && window.__game.hunt.found.size === 2 && document.querySelectorAll('#huntbar b.got').length === 2));
await W(800); ok('resume line queued/played', await E(() => window.__game.ctx.Narrator.id === 'hunt_resume' || window.__game.ctx.Narrator.queue.some(q => q.id === 'hunt_resume')));
// hunt list from the map button, then restart
await page.click('#mapbtn', { force: true }); await W(500); await page.click('#mo-hunt', { force: true }); await W(600);
ok('hunt list opens from the map', await E(() => document.querySelector('#huntov').classList.contains('on')));
if (process.env.SHOTS) { await page.screenshot({ path: `${OUT}/7-hunt-list.png` }); }
await page.click('#huntov .h-restart', { force: true }); await W(500);
ok('restart clears progress', await E(() => window.__game.hunt.found.size === 0 && window.__game.hunt.on && !document.querySelector('#huntov').classList.contains('on')));
// find everything -> win
await E(async () => { const H = window.__game.hunt; window.__game.wear('A'); for (const it of H.ITEMS) { window.__game.teleport(it.x + .4, it.z + .4, 0); await new Promise(r => setTimeout(r, 900)); } });
await W(2500);
const win = await E(() => [window.__game.hunt.done, window.__game.hunt.found.size, window.__game.ctx.Narrator.id, window.__game.ctx.Narrator.queue.map(q => q.id), document.querySelector('#celebrate').classList.contains('go')]);
ok('all found -> win + celebration', win[0] && win[1] === 7 && win[4], JSON.stringify(win));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
