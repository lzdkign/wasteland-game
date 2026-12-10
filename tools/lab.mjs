// v0.14 Meltdown Lab test: walk in through the bunker door (3 ways), walk the whole interior, use every station,
// mix reactions + a boom, the prize, walk back out. usage: node tools/lab.mjs   env URL, SHOTS=1 (-> /workspace/wasteland-game-shots/v14-*.png)
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const SHOTS = '/workspace/wasteland-game-shots';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
let fails = 0; const ok = (name, cond, info) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, info ?? ''); };
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const shot = async (n) => { if (process.env.SHOTS) await page.screenshot({ path: `${SHOTS}/${n}` }); };
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); const G = window.__game; G.ctx.points.reset(); G.ctx.Narrator.stop(); G.danger.auto = false; G.ctx.save.bunkerOpen = true; G.ctx.save.write(); });
const realm = () => E(() => window.__game.ctx.realm);
const leave = async () => { await E(() => window.__game.GAMES.find(g => g.id === 'bunker').lab.leaveRealm(false)); await W(200); };

// 1) approach: the open door says "walk right in" and offers the green door button (not the Simon play button)
await E(() => window.__game.teleport(-48, -25, Math.PI)); await E(() => window.__game.step(30));
const ap = await E(() => [window.__game.ctx.Narrator.id, document.querySelector('#action').classList.contains('on'), document.querySelector('#action').style.backgroundColor || getComputedStyle(document.querySelector('#action')).backgroundColor]);
ok('open door: lab_door line + door button', ap[0] === 'lab_door' && ap[1], JSON.stringify(ap));

// 2) WALK IN with the joystick: from ~5 m out straight at the doorway (real physics, collisions on)
const walkIn = await E(() => {
  const G = window.__game, b = G.GAMES.find(g => g.id === 'bunker'), s = b.toWorld(0.6, 7.5), t = b.toWorld(0, 2.3);
  G.teleport(s.x, s.z, 0); G.step(5); b.armed = true; const path = [];
  for (let i = 0; i < 400 && G.ctx.realm === 'world'; i++) { const p = G.hero.pos, dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1; G.step(1, .05, { x: dx / d * 2.4, z: dz / d * 2.4 }); if (i % 20 === 0) path.push([+p.x.toFixed(2), +p.z.toFixed(2)]); }
  return { realm: G.ctx.realm, path };
});
await W(700);
ok('walk through the doorway with the joystick -> inside the lab', (await realm()) === 'bunker', JSON.stringify(walkIn));
await shot('v14-lab-overview.png');
const intro = await E(() => window.__game.ctx.Narrator.id); ok('first entry: meltdown story intro', intro === 'lab_intro', intro);

// 3) walk the whole interior: every station spot + the room loop, positions stay finite and in bounds
const tour = await E(() => {
  const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab, b = L.room.bounds, out = [];
  const go = (x, z) => { for (let i = 0; i < 260; i++) { const p = G.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .4) return true; G.step(1, .05, { x: dx / d * 2.4, z: dz / d * 2.4 }); if (!isFinite(p.x) || !isFinite(p.z)) return 'NaN'; } return Math.hypot(x - G.hero.pos.x, z - G.hero.pos.z); };
  const X = L.room.entry.x, Z = 0;
  const loop = [[X - 2.5, -3.5], [X - 6.6, -2.9 + 3], [X - 7, -1.6], [X - 6.6, 2.3], [X - 2.5, 3.4], [X + 2.5, 3.4], [X + 6.8, 2.6], [X + 6.6, -.9], [X + 4.6, -3.1], [X + 1, -5], [X - 1, -4.9]];
  for (const [x, z] of loop) out.push(['loop', go(x, z), +G.hero.pos.x.toFixed(2), +G.hero.pos.z.toFixed(2)]);
  for (const s of L.room.spots) { const r = go(s.x, s.z); out.push([s.id, r === true || r < s.r, L.near(s.id)]); }
  const p = G.hero.pos, inB = p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
  return { out, inB, realm: G.ctx.realm };
});
const loopOK = tour.out.filter(r => r[0] === 'loop').every(r => r[1] === true || (typeof r[1] === 'number' && r[1] < 1.6));
ok('walk the room loop (no NaN, not stuck)', loopOK && tour.inB && tour.realm === 'bunker', JSON.stringify(tour.out.filter(r => r[0] === 'loop')));
ok('reach every station (near ring lights up)', tour.out.filter(r => r[0] !== 'loop').every(r => r[1] && r[2]), JSON.stringify(tour.out.filter(r => r[0] !== 'loop')));

// 4) station picture bar: tap the mix picture from far away -> walks there and opens the bench
await E(() => { const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab; G.teleport(L.room.entry.x + 4, -2, 0); });
await page.click('#labbar button[data-st="mix"]', { force: true });
const opened = await E(() => { const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab; for (let i = 0; i < 300 && !L.station; i++) G.step(1); return [L.station, document.querySelector('#labov').classList.contains('on'), G.ctx.Narrator.id]; });
ok('tap station picture -> walks over and opens the mixing bench', opened[0] === 'mix' && opened[1] && opened[2] === 'lab_pick', JSON.stringify(opened));
await W(300);
// a mix: blue + yellow -> green (always the same for that pair)
// v0.16.1: the bench ignores taps while it is busy (a reaction is pending for 650 ms and the bench stays busy ~1.8 s after),
// so wait until it is idle before each tap; otherwise a tap under load is silently dropped (the old timing flake).
const idle = () => page.waitForFunction(() => { const L = window.__game.GAMES.find(g => g.id === 'bunker').lab; return !L.busy; }, null, { timeout: 15000 }).catch(() => {});
const tapB = async (id) => { await idle(); await page.click(`.lm-b[data-b="${id}"]`, { force: true }); await W(450); };
await tapB('B'); const p2 = await E(() => window.__game.ctx.Narrator.id); await tapB('Y'); await W(900);
let m = await E(() => { const L = window.__game.GAMES.find(g => g.id === 'bunker').lab; return [L.lastMix, window.__game.ctx.Narrator.id, (window.__game.ctx.save.labFound || []).length, L.fx && L.fx.kind]; });
ok('mix blue+yellow -> green color change, narrated', m[0] === 'BY' && m[1] === 'mix_by' && m[2] === 1 && m[3] === 'color' && p2 === 'lab_pick2', JSON.stringify([p2, m]));
await W(1900);
await tapB('B'); await tapB('W'); await W(1500); await shot('v14-mix.png');
m = await E(() => { const L = window.__game.GAMES.find(g => g.id === 'bunker').lab; return [L.lastMix, window.__game.ctx.Narrator.id, L.fx.kind]; });
ok('blue+clear -> foam overflow', m[0] === 'BW' && m[1] === 'mix_bw' && m[2] === 'foam', JSON.stringify(m));
await W(1200);
// the kid-safe boom: red + green
const before = await E(() => [window.__game.ctx.realm, window.__game.danger.state]);
await tapB('R'); await tapB('G'); await W(1000); await shot('v14-boom.png');
m = await E(() => { const L = window.__game.GAMES.find(g => g.id === 'bunker').lab; return [L.lastMix, window.__game.ctx.Narrator.id, document.querySelector('#labboom').className, L.station, window.__game.ctx.realm, window.__game.danger.state]; });
ok('red+green -> kid-safe boom: flash + soot + funny line, nothing lost', m[0] === 'RG' && m[1] === 'mix_rg' && m[2] === 'on' && m[3] === 'mix' && m[4] === 'bunker' && m[5] === before[1], JSON.stringify(m));
await W(2600);
// same pair again = same result; same bottle twice = put it back
await tapB('Y'); await tapB('B'); await W(800);
m = await E(() => window.__game.GAMES.find(g => g.id === 'bunker').lab.lastMix); ok('same pair in either order -> same reaction', m === 'BY', m);
await W(1900);
await tapB('P'); await tapB('P'); m = await E(() => window.__game.GAMES.find(g => g.id === 'bunker').lab.mixSel.length); ok('tap the same bottle twice -> put back', m === 0, m);
// discover 5 -> Lab mission + cheer; all 15 -> big cheer
const disc = await E(async () => {
  const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab, keys = ['RY', 'YP', 'GW', 'PW', 'RW', 'YW', 'RP', 'BG', 'GP', 'YG', 'BP', 'RB'];
  const idleP = async () => { for (let i = 0; i < 150 && L.busy; i++) await new Promise(r => setTimeout(r, 100)); };
  const res = []; for (const k of keys) { await idleP(); L.mixSel = []; L.pickBottle(k[0]); L.pickBottle(k[1]); await new Promise(r => setTimeout(r, 900)); await idleP(); res.push((G.ctx.save.labFound || []).length); }
  return { n: (G.ctx.save.labFound || []).length, lab: G.ranks.missions.has('lab'), res };
});
ok('discover mixes: Lab mission at 5, all 15 found', disc.n === 15 && disc.lab, JSON.stringify(disc));
await page.click('#labov .lab-x', { force: true }); await W(400);
ok('close button closes the station', await E(() => !document.querySelector('#labov').classList.contains('on') && !window.__game.GAMES.find(g => g.id === 'bunker').lab.station));

// 5) every other station opens with its voice line and does its thing
const L = 'window.__game.GAMES.find(g => g.id === "bunker").lab';
const openSt = async (id) => { await E(([id]) => { const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab; L.closeStation(); const s = L.room.spots.find(x => x.id === id); G.teleport(s.x, s.z, 0); }, [id]); await W(200); await page.click(`#labbar button[data-st="${id}"]`, { force: true }); await W(500); return E(() => [window.__game.GAMES.find(g => g.id === 'bunker').lab.station, window.__game.ctx.Narrator.id]); };
let r = await openSt('volcano'); ok('volcano opens + intro', r[0] === 'volcano' && r[1] === 'volcano_intro', JSON.stringify(r));
await page.click('.lv-c:nth-child(2)', { force: true }); await W(450); await page.click('#labov [data-go]', { force: true }); await W(700);
r = await E(() => [window.__game.ctx.Narrator.id, window.__game.GAMES.find(g => g.id === 'bunker').lab.fx.kind]); ok('volcano erupts (foam)', r[0] === 'volcano_go' && r[1] === 'volcano', JSON.stringify(r));
r = await openSt('ooze'); ok('ooze opens + intro', r[0] === 'ooze' && r[1] === 'ooze_intro', JSON.stringify(r));
for (let i = 0; i < 4; i++) { await page.click('#labov [data-go]', { force: true }); await W(480); }
r = await E(() => [window.__game.ctx.Narrator.id, window.__game.GAMES.find(g => g.id === 'bunker').lab.oozeMade]); ok('4 cranks fill the ooze jar', r[0] === 'ooze_full' && r[1] === 1, JSON.stringify(r));
r = await openSt('tesla'); await page.click('#labov [data-go]', { force: true }); await W(500);
r = [r, await E(() => [window.__game.ctx.Narrator.id, window.__game.GAMES.find(g => g.id === 'bunker').lab.zapT != null])]; ok('tesla button -> lightning', r[0][0] === 'tesla' && r[1][0] === 'tesla_zap' && r[1][1], JSON.stringify(r));
r = await openSt('micro'); ok('microscope opens + intro', r[0] === 'micro' && r[1] === 'micro_intro', JSON.stringify(r));
for (let i = 0; i < 6; i++) {
  const pt = await E(() => { const L = window.__game.GAMES.find(g => g.id === 'bunker').lab, g = L.germs.find(x => !x.cured), rc = L.cv.getBoundingClientRect(), k = rc.width / 420; return g ? { x: rc.left + g.x * k + 12, y: rc.top + g.y * k - 10 } : null; });
  if (pt) { await page.mouse.click(pt.x, pt.y); await W(450); }
}
r = await E(() => [window.__game.ctx.Narrator.id, window.__game.GAMES.find(g => g.id === 'bunker').lab.germs.filter(g => !g.cured).length]); ok('tap all 6 zombie germs -> cured', r[0] === 'micro_done' && r[1] === 0, JSON.stringify(r));
r = await openSt('tank'); await W(300); await page.click('#labov .lab-cv', { force: true }); await W(500);
r = [r, await E(() => [window.__game.ctx.Narrator.id, window.__game.GAMES.find(g => g.id === 'bunker').lab.room.anim.tank.wave > 0])]; ok('tap the tank -> sleepy zombie waves', r[0][0] === 'tank' && r[1][0] === 'tank_tap1' && r[1][1], JSON.stringify(r));
r = await openSt('reactor'); ok('reactor opens + intro', r[0] === 'reactor' && r[1] === 'reactor_intro', JSON.stringify(r));
for (let i = 0; i < 6; i++) { await page.click(`.lr-b[data-i="${i}"]`, { force: true }); await W(430); }
r = await E(() => [window.__game.ctx.Narrator.id, window.__game.GAMES.find(g => g.id === 'bunker').lab.rDone]); ok('press all 6 lights -> reactor cooled', r[0] === 'reactor_ok' && r[1], JSON.stringify(r));
await E(() => window.__game.GAMES.find(g => g.id === 'bunker').lab.closeStation());

// 6) golden prize, then walk back out of the doorway
r = await E(() => { const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab, s = L.room.prizeSpot; G.teleport(s.x, s.z, 0); G.step(3); return [G.ctx.save.bunkerPrize, L.room.gold.visible]; });
ok('golden GP-5 prize picked up', r[0] === true && r[1] === false, JSON.stringify(r));
const out = await E(async () => {
  const G = window.__game, L = G.GAMES.find(g => g.id === 'bunker').lab, e = L.room.entry;
  for (let i = 0; i < 200 && G.ctx.realm === 'bunker'; i++) { const p = G.hero.pos, dx = e.x - p.x, dz = (e.z - 2) - p.z, d = Math.hypot(dx, dz) || 1; G.step(1, .05, { x: dx / d * 2.4, z: dz / d * 2.4 }); }
  await new Promise(r => setTimeout(r, 900)); const b = G.GAMES.find(g => g.id === 'bunker');
  return [G.ctx.realm, b.inDoorZone(G.hero.pos), isFinite(G.hero.pos.x)];
});
ok('walk out of the doorway -> back outside, not instantly re-entering', out[0] === 'world' && !out[1] && out[2], JSON.stringify(out));
await E(() => window.__game.step(40)); ok('stays outside after exit', (await realm()) === 'world');

// 7) the other two ways in: the green door button, and a tap on the door itself
await E(() => { const G = window.__game, b = G.GAMES.find(g => g.id === 'bunker'), s = b.toWorld(-1.5, 6); G.teleport(s.x, s.z, Math.PI + .5); G.step(20); });
await W(300);
await E(() => document.querySelector('#action').click());
r = await E(async () => { const G = window.__game; for (let i = 0; i < 300 && G.ctx.realm === 'world'; i++) G.step(1); await new Promise(r => setTimeout(r, 700)); return [G.ctx.realm, G.ctx.Narrator.id]; });
ok('door button walks him in', r[0] === 'bunker' && r[1] === 'lab_back', JSON.stringify(r));
await leave(); await E(() => window.__game.step(10));
await E(() => { const G = window.__game, b = G.GAMES.find(g => g.id === 'bunker'), s = b.toWorld(1.2, 8); G.teleport(s.x, s.z, 0); const d = b.doorWorld; G.hero.heading = Math.atan2(d.x - s.x, d.z - s.z); G.controls.snapBehind(G.hero.heading); G.step(4); });
await W(1200); await shot('v14-door.png');
const scr = await E(() => { const G = window.__game, b = G.GAMES.find(g => g.id === 'bunker'), d = b.doorWorld; const v = new G.hero.pos.constructor(d.x, G.hero.pos.y + .7, d.z).project(G.camera); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight }; });
await page.mouse.click(scr.x, scr.y);
r = await E(async () => { const G = window.__game; for (let i = 0; i < 400 && G.ctx.realm === 'world'; i++) G.step(1); await new Promise(r => setTimeout(r, 700)); return G.ctx.realm; });
ok('tap on the door walks him in', r === 'bunker', JSON.stringify([scr, r]));
await leave();
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close();
