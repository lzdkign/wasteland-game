// Functional test with real taps/drags: joystick walk, map pin travel, wardrobe card, geiger round.
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false })).newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
await page.click('#enter', { force: true }); await page.waitForTimeout(800);
const pos = () => page.evaluate(() => window.__game.hero.pos.toArray().map(v => +v.toFixed(2)));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
// joystick: drag up = walk forward
let p0 = await pos(); const st = await page.locator('#stick').boundingBox(); const cx = st.x + st.width / 2, cy = st.y + st.height / 2;
await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx, cy - 60, { steps: 4 }); await page.waitForTimeout(3000); await page.mouse.up();
let p1 = await pos(); ok('joystick walks', Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > .5, JSON.stringify([p0, p1]));
// drag-look rotates camera
const yaw0 = await page.evaluate(() => window.__game.controls.yaw);
await page.mouse.move(600, 200); await page.mouse.down(); await page.mouse.move(450, 200, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(300);
ok('drag look', Math.abs((await page.evaluate(() => window.__game.controls.yaw)) - yaw0) > .05);
// map: tap Geiger pin -> travel
await page.click('#mapbtn'); await page.waitForTimeout(600); ok('map opens', await page.evaluate(() => document.querySelector('#mapov').classList.contains('on')));
const pins = await page.$$eval('#mo-map .pin', a => a.map(e => e.dataset.id || e.getAttribute('aria-label') || e.className)); console.log('pins', JSON.stringify(pins));
const gpin = page.locator('#mo-map .pin[data-id="geiger"]');
await gpin.click({ force: true }); await page.waitForTimeout(1500); p1 = await pos();
ok('map travel to geiger', Math.hypot(p1[0] - 47, p1[2] - 76) < 14, JSON.stringify(p1));
// action button starts geiger
await page.waitForTimeout(500); const act = await page.evaluate(() => document.querySelector('#action').classList.contains('on')); ok('play button offered', act);
if (act) { await page.click('#action', { force: true }); await page.waitForTimeout(600); }
ok('geiger active', await page.evaluate(() => window.__game.active && window.__game.active.id === 'geiger'));
for (let r = 0; r < 3; r++) {
  await page.evaluate(() => { const t = window.__game.active.target; window.__game.teleport(t.x + .3, t.y + .3, 0); }); await page.waitForTimeout(400);
  await page.click("#action", { force: true }); await page.waitForTimeout(7500);
}
const g = await page.evaluate(() => ({ found: window.__game.GAMES.find(g => g.id === 'geiger').found, active: !!window.__game.active }));
ok('geiger 3 found -> win', g.found >= 3, JSON.stringify(g));
// map to camp, wardrobe card
await page.evaluate(() => window.__game.active && window.__game.active.stop(window.__game.ctx, true));
await page.evaluate(() => window.__game.teleport(8.5, 91.5, 0)); await page.waitForTimeout(500);
await page.click('#suitbtn', { force: true }); await page.waitForTimeout(500);
await page.click('#wardrobe .card[data-id="B"]', { force: true }); await page.waitForTimeout(800);
ok('wardrobe wear B', (await page.evaluate(() => window.__game.hero.suit)) === 'B');
// travel into A zone with B suit -> stops at A gate
await page.evaluate(() => window.__game.api.travel(64, 22)); await page.waitForTimeout(1200); p1 = await pos();
ok('blocked at A gate', Math.hypot(p1[0] - 64, p1[2] - 22) > 30 && Math.abs(p1[0] - 64) < 6, JSON.stringify(p1));
// separate areas: walking north into the closed orange gate in suit D is blocked
await page.evaluate(() => { window.__game.wear('D'); window.__game.teleport(0, 34, Math.PI); }); await page.waitForTimeout(400);
await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx, cy - 60, { steps: 4 }); await page.waitForTimeout(4000); await page.mouse.up(); p1 = await pos();
ok('closed gate blocks suit D', p1[2] > 29 && p1[2] < 33.5, JSON.stringify(p1));
// changing closets: walk in with the wrong suit -> changed + narrated; with a good suit -> "already safe"
const cl = await page.evaluate(async () => { const G = window.__game, out = []; for (const c of G.ctx.area.closets) { G.wear('D'); G.teleport(c.front.x, c.front.z, 0); await new Promise(r => setTimeout(r, 500)); G.ctx.Narrator.stop(); G.teleport(c.inside.x, c.inside.z, 0); await new Promise(r => setTimeout(r, 1200)); out.push([c.ring.id, G.hero.suit, G.ctx.Narrator.id]); } G.teleport(G.ctx.area.closets[0].front.x, G.ctx.area.closets[0].front.z, 0); await new Promise(r => setTimeout(r, 600)); G.wear('A'); G.ctx.Narrator.stop(); G.teleport(G.ctx.area.closets[0].inside.x, G.ctx.area.closets[0].inside.z, 0); await new Promise(r => setTimeout(r, 900)); out.push(['ok', G.hero.suit, G.ctx.Narrator.id]); return out; });
ok('closets change suit + narrate', cl.slice(0, 3).every(([id, s, n]) => s === id && n === 'closet_' + id), JSON.stringify(cl));
ok('closet keeps a better suit', cl[3][1] === 'A' && cl[3][2] === 'closet_ok', JSON.stringify(cl[3]));
await page.evaluate(() => window.__game.wear('B'));
// medic cure
await page.evaluate(() => { window.__game.S.infected = true; window.__game.teleport(-12, 90.5, 0); }); await page.waitForTimeout(2500);
ok('medic cures', !(await page.evaluate(() => window.__game.S.infected)), JSON.stringify(await page.evaluate(() => [window.__game.hero.pos.toArray(), window.__game.S.t, document.querySelector('#wardrobe').className])));
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); await browser.close();
