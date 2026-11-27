// Buildings / points / indoor crew / Dark Grass functional test. usage: node tools/explore.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-tools/shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/${n}.png` }); };
async function boot() { await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900); }
await boot();
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); });

// doors: every building's door spot is reachable (not inside anything) and on the same side of any fence as the building
const doors = await E(() => { const G = window.__game, out = []; for (const b of G.indoors.list) { const p = { x: b.trig.x, y: 0, z: b.trig.z }; G.ctx.world.collide(p, .28, { x: b.trig.x, z: b.trig.z }); const m = Math.hypot(p.x - b.trig.x, p.z - b.trig.z); out.push([b.id, +m.toFixed(2)]); } return out; });
ok('17 buildings, every door reachable', doors.length === 17 && doors.every(d => d[1] < .05), JSON.stringify(doors.filter(d => d[1] >= .05)));
// walk into a door with real movement -> inside
const walked = await E(async () => { const G = window.__game, b = G.indoors.list[0]; G.wear('D'); G.teleport(b.out.x, b.out.z, b.outHeading + Math.PI); await new Promise(r => setTimeout(r, 2600));
  const dx = b.trig.x - b.out.x, dz = b.trig.z - b.out.z, l = Math.hypot(dx, dz); for (let i = 0; i < 90 && G.ctx.realm === 'world'; i++) { G.hero.update(1 / 30, dx / l * 1.4, dz / l * 1.4, G.ctx.Sfx); await new Promise(r => requestAnimationFrame(r)); }
  await new Promise(r => setTimeout(r, 900)); return [G.ctx.realm, G.indoors.cur && G.indoors.cur.b.id, G.ctx.Narrator.id]; });
ok('walking into a doorway goes inside + narrated', walked[0] === 'indoor' && walked[1] === 'b0' && /^in_/.test(walked[2]), JSON.stringify(walked));
await shot('7-inside-building');
// pick up a collectible -> points + spoken line + HUD
const pk = await E(async () => { const G = window.__game, it = G.indoors.cur.it.items[0]; G.teleport(it.x + .3, it.z + .3, 0); await new Promise(r => setTimeout(r, 1200)); return [it.kind, G.ctx.points.score, G.ctx.Narrator.id, document.querySelector('#score b').textContent, G.ctx.points.has(it.id)]; });
ok('collectible gives points + line + HUD', pk[1] > 0 && pk[2] === 'pts_' + pk[0] && pk[3] === String(pk[1]) && pk[4], JSON.stringify(pk));
// walk out through the doorway -> outside by the door
const out = await E(async () => { const G = window.__game, it = G.indoors.cur.it; G.teleport(it.exitAt.x, it.exitAt.z - .6, 0); for (let i = 0; i < 40 && G.ctx.realm !== 'world'; i++) { G.hero.update(1 / 30, 0, 1.4, G.ctx.Sfx); await new Promise(r => requestAnimationFrame(r)); } await new Promise(r => setTimeout(r, 900)); const b = G.indoors.list[0]; return [G.ctx.realm, +Math.hypot(G.hero.pos.x - b.out.x, G.hero.pos.z - b.out.z).toFixed(2)]; });
ok('walk out -> back outside at the door', out[0] === 'world' && out[1] < 1, JSON.stringify(out));
// every interior builds, has things to collect, and labs/guards are where they should be
const all = await E(async () => { const G = window.__game, I = G.indoors, res = []; for (const b of I.list) { I.goIn(b, true); const it = I.cur.it; res.push([b.id, it.items.length, !!it.lab, !!it.guard, it.items.filter(i => i.kind === 'gp5').length]); I.leaveRealm(true); } return res; });
ok('all interiors build with collectibles', all.every(r => r[1] >= 1), JSON.stringify(all));
ok('labs + guards present (8 labs, 7 guards), GP-5s around', all.filter(r => r[2]).length === 8 && all.filter(r => r[3]).length === 7 && all.reduce((a, r) => a + r[4], 0) >= 8, JSON.stringify([all.filter(r => r[2]).length, all.filter(r => r[3]).length, all.reduce((a, r) => a + r[4], 0)]));
// Level A guard: blocks + warns in suit B, lets you through in A
const gd = await E(async () => { const G = window.__game, I = G.indoors, b = I.list[4]; G.wear('B'); I.goIn(b, true); const it = I.cur.it; G.teleport(it.guard.block.x - 3, it.guard.block.z, Math.PI / 2); await new Promise(r => setTimeout(r, 1500));
  const said = G.ctx.Narrator.id; G.hero.place(it.guard.block.x - .7, it.guard.block.z, Math.PI / 2); for (let i = 0; i < 60; i++) { G.hero.update(1 / 30, 1.5, 0, G.ctx.Sfx); await new Promise(r => requestAnimationFrame(r)); } const blocked = G.hero.pos.x < it.guard.block.x;
  G.wear('A'); G.teleport(it.guard.block.x - 3, it.guard.block.z, Math.PI / 2); await new Promise(r => setTimeout(r, 2600)); const said2 = G.ctx.Narrator.id;
  G.hero.place(it.guard.block.x - .7, it.guard.block.z, Math.PI / 2); for (let i = 0; i < 60; i++) { G.hero.update(1 / 30, 1.5, 0, G.ctx.Sfx); await new Promise(r => requestAnimationFrame(r)); } const passed = G.hero.pos.x > it.guard.block.x + .5;
  return [said, blocked, said2, passed]; });
ok('Level A crew warns + blocks the room in suit B', gd[0] === 'crew_in_stop' && gd[1], JSON.stringify(gd));
ok('Level A crew lets Level A through', gd[2] === 'crew_in_ok' && gd[3], JSON.stringify(gd));
await E(() => window.__game.indoors.leaveRealm(true));
// map travel from inside a building exits cleanly
const mt = await E(async () => { const G = window.__game; G.indoors.goIn(G.indoors.list[2], true); G.api.travel(1.5, 87); await new Promise(r => setTimeout(r, 1200)); return [G.ctx.realm, G.scene.children.filter(o => o.visible).length > 50]; });
ok('map travel from inside exits to the world', mt[0] === 'world' && mt[1], JSON.stringify(mt));
// Dark Grass: trailhead -> deep realm, darker deeper, treasure, home button, walk-back exit
const dg = await E(async () => { const G = window.__game, D = G.deep, T = { x: 84, z: 86 }; G.teleport(T.x - 4, T.z - 4, Math.atan2(1, 1)); await new Promise(r => setTimeout(r, 1500));
  for (let i = 0; i < 120 && G.ctx.realm === 'world'; i++) { G.hero.update(1 / 30, .7 * 1.4, .7 * 1.4, G.ctx.Sfx); await new Promise(r => requestAnimationFrame(r)); }
  await new Promise(r => setTimeout(r, 1200)); const r1 = [G.ctx.realm, G.ctx.Narrator.id, G.scene.fog.density];
  const px = s => -6000 + 7 * Math.sin(s / 41) + 3 * Math.sin(s / 17 + 1);
  G.teleport(px(700), -700, Math.PI); await new Promise(r => setTimeout(r, 1500)); const fog2 = G.scene.fog.density;
  const before = G.ctx.points.score; G.teleport(px(720) + 1.1, -720, Math.PI); await new Promise(r => setTimeout(r, 1200)); const gained = G.ctx.points.score - before;
  return [...r1, fog2, gained, G.ctx.Narrator.id]; });
ok('walk under the arch -> Dark Grass + narrated', dg[0] === 'deep' && dg[1] === 'deep_start', JSON.stringify(dg));
ok('deeper = darker (denser fog)', dg[3] > dg[2] + .02, JSON.stringify(dg));
ok('deep treasure gives points', dg[4] === 100 && dg[5] === 'deep_r3', JSON.stringify(dg));
await shot('8-dark-grass');
await page.click('#deephome', { force: true }); await W(1500);
const hm = await E(() => [window.__game.ctx.realm, Math.hypot(window.__game.hero.pos.x - 84, window.__game.hero.pos.z - 86).toFixed(1)]);
ok('house button -> back at the trailhead', hm[0] === 'world' && +hm[1] < 5, JSON.stringify(hm));
const wb = await E(async () => { const G = window.__game; G.deep.armed = true; G.deep.dive(true); await new Promise(r => setTimeout(r, 400)); G.teleport(G.hero.pos.x, 4, 0); for (let i = 0; i < 60 && G.ctx.realm !== 'world'; i++) { G.hero.update(1 / 30, 0, 1.4, G.ctx.Sfx); await new Promise(r => requestAnimationFrame(r)); } await new Promise(r => setTimeout(r, 900)); return G.ctx.realm; });
ok('walking back past the start leaves the Dark Grass', wb === 'world', wb);
// saved
const sc = await E(() => window.__game.ctx.points.score);
await boot();
const sc2 = await E(() => [window.__game.ctx.points.score, document.querySelector('#score b').textContent]);
ok('points saved across reload', sc2[0] === sc && sc2[1] === String(sc), JSON.stringify([sc, sc2]));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); await browser.close();
