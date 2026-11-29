// v0.7 systems: danger (storm + chase), loot respawn, ranks, puppy rescue, day/night + flashlight.
// usage: node tools/t25.mjs   env URL, OUT, SHOTS=1
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/wasteland-tools/shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
const tick = (n = 24, dt = 0.05) => E(({ n, dt }) => { const ctx = window.__game.ctx, p = ctx.hero.pos; for (let i = 0; i < n; i++) { const d = window.__game.danger; d.update(dt, ctx); for (const z of ctx.infected) z.update(dt, p); for (const m of window.__game.MODES) if (m !== d && m.update) m.update(dt, ctx); if (ctx.guide) ctx.guide.present(dt, ctx); } }, { n, dt });
const goWorld = () => E(() => { const ctx = window.__game.ctx; if (ctx.realm !== 'world' && ctx.realmOwner) ctx.realmOwner.leaveRealm(true); window.__game.UI.fade(false); });
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(800);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

const knobs = await E(() => { const d = window.__game.danger; return { r: d.CHASE_R, grace: d.CHASE_GRACE, spd: d.CHASE_SPD, burst: d.CHASE_BURST, first: d.FIRST_AUTO, firstVar: d.FIRST_VAR, gap: d.STORM_GAP, gapVar: d.STORM_GAP_VAR, stormT: d.STORM_T, run: d.HERO_RUN, wait: +d.wait.toFixed(1) }; });
ok('chase trigger is ~10 ft (3 m), zombies 85–90% of run speed, short grace', knobs.r === 3 && knobs.grace === 3 && knobs.spd >= 3.2 * 0.85 && knobs.spd <= 3.2 * 0.9 && knobs.burst > knobs.spd, JSON.stringify(knobs));
ok('storms last 30 s; first in 60–90 s, then every 60–120 s', knobs.stormT === 30 && knobs.first === 60 && knobs.firstVar === 30 && knobs.gap === 60 && knobs.gapVar === 60 && knobs.wait >= 60 && knobs.wait <= 90, JSON.stringify(knobs));

// ---- ranks start as Rookie, badge on HUD ----
ok('start as Rookie on the HUD', await E(() => document.querySelector('#rankbadge').dataset.id === 'rookie'));

// ---- flashlight button + day/night (everything still visible) ----
ok('flashlight button is on screen', await E(() => !!document.querySelector('#flashbtn')));
await E(() => { window.__game.daynight.set(1); window.__game.teleport(1.5, 87, 0); });
{ const t0 = Date.now(); while (Date.now() - t0 < 4000 && (await E(() => window.__game.daynight.fill.intensity)) < .3) await W(150); }
const night = await E(() => { const d = window.__game.daynight, L = window.__game.ctx.light; return { night: +d.night.toFixed(2), fill: +d.fill.intensity.toFixed(2), sun: +L.sun.intensity.toFixed(2), bg: +window.__game.scene.backgroundIntensity.toFixed(2), realm: window.__game.ctx.realm }; });
ok('night: moonlight fill, sun dim, scene still lit', night.night === 1 && night.fill > .3 && night.sun > .2 && night.bg > .12, JSON.stringify(night));
if (process.env.SHOTS) { await E(() => { window.__game.teleport(4, 86, -0.4); window.__game.controls.dist = 4.2; }); await W(700); await page.screenshot({ path: `${OUT}/15-night.png` }); }
await E(() => document.querySelector('#flashbtn').click()); await W(500);
const fl = await E(() => ({ on: window.__game.daynight.on, i: +window.__game.daynight.flash.intensity.toFixed(2), cap: document.querySelector('#caption').classList.contains('on'), id: window.__game.ctx.Narrator.id }));
ok('flashlight toggles on (beam + caption)', fl.on && fl.i > 1 && (fl.cap || fl.id === 'flash_on'), JSON.stringify(fl));
if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/16-flashlight.png` });
await E(() => { window.__game.daynight.on && document.querySelector('#flashbtn').click(); window.__game.daynight.set(0); }); await W(300);

// ---- radiation storm: warning, green sky, hide beacons, walk to hide ----
await E(() => { window.__game.teleport(0, 80, 0); window.__game.ctx.Narrator.stop(); }); await W(400);
const started = await E(() => window.__game.danger.start('storm'));
ok('storm starts (siren + warning line)', started && await E(() => { const d = window.__game.danger; return d.state === 'warn' && d.kind === 'storm' && window.__game.ctx.Narrator.id === 'storm_warn'; }));
{ const t0 = Date.now(); while (Date.now() - t0 < 8000 && (await E(() => window.__game.danger.storm)) < .7) await W(200); }
const vis = await E(() => { const d = window.__game.danger, fog = window.__game.scene.fog.color; return { marks: d.marks.filter(m => m.g.visible).length, hud: document.querySelector('#hidehud').classList.contains('on'), goal: d.goal && { x: +d.goal.x.toFixed(1), z: +d.goal.z.toFixed(1), r: d.goal.r }, fog: [+fog.r.toFixed(2), +fog.g.toFixed(2), +fog.b.toFixed(2)], storm: +d.storm.toFixed(2), cap: document.querySelector('#caption').textContent.slice(0, 40) }; });
ok('hide beacons + HUD + sky going green + caption', vis.marks >= 1 && vis.hud && vis.storm > .6 && vis.fog[1] > vis.fog[0] && /siren|storm|hide|green/i.test(vis.cap), JSON.stringify(vis));
if (process.env.SHOTS) { await E(() => { const g = window.__game.danger.goal; window.__game.teleport(g.x, g.z + 6.5, Math.PI); window.__game.controls.dist = 4.4; }); await W(900); await page.screenshot({ path: `${OUT}/17-storm.png` }); }
const pts0 = await E(() => window.__game.ctx.points.score);
await E(() => { const g = window.__game.danger.goal; window.__game.teleport(g.x, g.z, 0); });
{ const t0 = Date.now(); while (Date.now() - t0 < 3000 && !await E((pts0) => { const d = window.__game.danger; return (d.state === 'hide' || d.state === 'idle') && window.__game.ctx.points.score === pts0 + 5; }, pts0)) await W(150); }
const hid = await E((pts0) => { const d = window.__game.danger; return { state: d.state, pts: window.__game.ctx.points.score, narr: window.__game.ctx.Narrator.id, pts0 }; }, pts0);
ok('reaching a hide ends the danger safely (+5)', (hid.state === 'hide' || hid.state === 'idle') && hid.pts === hid.pts0 + 5 && (hid.narr === 'storm_hide' || hid.narr === 'storm_safe'), JSON.stringify(hid));

// ---- storm "down": wake at the medic, no star loss ----
await W(6000); // let hide -> allClear
await E(() => { window.__game.teleport(0, 80, 0); window.__game.ctx.Narrator.stop(); window.__game.danger.start('storm'); }); await W(300);
await E(() => { const d = window.__game.danger; d.state = 'active'; d.age = 30; });
{ const t0 = Date.now(); while (Date.now() - t0 < 4000 && (await E(() => { const p = window.__game.hero.pos, m = window.__game.ctx.area.medic; return Math.hypot(p.x - m.x, p.z - m.z); })) > 6) await W(150); }
const down = await E(() => { const p = window.__game.hero.pos, m = window.__game.ctx.area.medic; return { state: window.__game.danger.state, d: Math.hypot(p.x - m.x, p.z - m.z), narr: window.__game.ctx.Narrator.id, pts: window.__game.ctx.points.score, fade: document.querySelector('#fade').classList.contains('on') || true }; });
ok('missed hide -> wake at medic, stars unchanged, kind line', down.d < 6 && down.pts === pts0 + 5 && down.narr === 'storm_down', JSON.stringify(down));

// ---- timer starts storms only (never a chase) ----
{ const t0 = Date.now(); while (Date.now() - t0 < 3000 && await E(() => document.querySelector('#fade').classList.contains('on'))) await W(150); }
await E(() => { window.__game.UI.fade(false); window.__game.teleport(0, 80, Math.PI); window.__game.ctx.Narrator.stop(); const d = window.__game.danger; d.auto = true; d.cool = 999; d.wait = 0; }); await tick(20); await W(200);
const timed = await E(() => { const d = window.__game.danger; return { state: d.state, kind: d.kind, narr: window.__game.ctx.Narrator.id }; });
ok('timer starts a storm, never a chase', timed.kind === 'storm' && timed.state === 'warn' && timed.narr === 'storm_warn', JSON.stringify(timed));
await E(() => { window.__game.danger.stop(); window.__game.danger.auto = false; window.__game.UI.fade(false); });

// ---- zombie chase: 10 ft trigger, music, run escapes, idle is caught, cooldown ----
await E(() => { window.__game.UI.fade(false); window.__game.ctx.Narrator.stop(); const d = window.__game.danger; d.stop(); d.auto = true; d.cool = 0; d.wait = 9999; const z = window.__game.ctx.infected[0].pos; window.__game.teleport(z.x + 2.3, z.z, 0); });
await tick(8);
{ const t0 = Date.now(); while (Date.now() - t0 < 3000 && (await E(() => window.__game.danger.kind)) !== 'chase') await W(150); }
const ch = await E(() => { const d = window.__game.danger, h = window.__game.hero.pos, zs = window.__game.ctx.infected.map(z => +Math.hypot(h.x - z.pos.x, h.z - z.pos.z).toFixed(2)), sfx = window.__game.ctx.Sfx; return { state: d.state, kind: d.kind, narr: window.__game.ctx.Narrator.id, wave: (d.wave || []).length, hud: document.querySelector('#hidehud').classList.contains('on'), marks: d.marks.filter(m => m.g.visible).length, music: !!(sfx._chase), closest: Math.min(...zs) }; });
ok('getting within ~10 ft starts a chase (line + music + hides + extras)', ch.state === 'warn' && ch.kind === 'chase' && ch.narr === 'chase_warn' && ch.wave === 2 && ch.hud && ch.marks >= 1 && ch.music && ch.closest < 3.2, JSON.stringify(ch));
if (process.env.SHOTS) { await E(() => { const g = window.__game.danger.goal; window.__game.teleport(g.x, g.z + 8, Math.PI); window.__game.controls.dist = 4.4; window.__game.UI.fade(false); }); await W(900); await page.screenshot({ path: `${OUT}/18-chase-run.png` }); }

// running straight to the highlighted hide reliably wins
const ran = await E(({ steps, dt }) => {
  const G = window.__game, ctx = G.ctx, d = G.danger, p = ctx.hero.pos, g = d.goal;
  const dx0 = g.x - p.x, dz0 = g.z - p.z, dist0 = Math.hypot(dx0, dz0) || 1;
  // start a fair 10 m from the hide, away from the pack
  G.teleport(g.x - (dx0 / dist0) * 10, g.z - (dz0 / dist0) * 10, Math.atan2(dx0, dz0));
  for (let i = 0; i < steps; i++) {
    const dx = g.x - p.x, dz = g.z - p.z, dist = Math.hypot(dx, dz) || 1, step = Math.min(3.2 * dt, dist);
    p.x += dx / dist * step; p.z += dz / dist * step;
    d.update(dt, ctx); for (const z of ctx.infected) z.update(dt, p);
    if (d.state === 'hide' || d.state === 'idle') return { state: d.state, i, narr: ctx.Narrator.id };
    if (d.state === 'down') return { state: d.state, i, caught: true };
  }
  return { state: d.state, age: d.age, narr: ctx.Narrator.id };
}, { steps: 280, dt: 0.05 });
ok('running straight to the hide escapes the chase', (ran.state === 'hide' || ran.state === 'idle') && !ran.caught, JSON.stringify(ran));
await E(() => { const d = window.__game.danger; if (d.state === 'hide') d.age = 6; }); await tick(8);
{ const t0 = Date.now(); while (Date.now() - t0 < 4000 && (await E(() => window.__game.danger.state)) !== 'idle') await W(150); }
const afterHide = await E(() => ({ state: window.__game.danger.state, cool: +window.__game.danger.cool.toFixed(1), music: !!window.__game.ctx.Sfx._chase && window.__game.ctx.Sfx._chase.g.gain.value > 0.02 }));
ok('after a hide: back to idle, NO cooldown (v0.14)', afterHide.state === 'idle' && afterHide.cool <= 0, JSON.stringify(afterHide));
await goWorld();
await E(() => { window.__game.danger.auto = true; window.__game.danger.wait = 9999; const z = window.__game.ctx.infected[0].pos; window.__game.teleport(z.x + 2.3, z.z, 0); }); await tick(12); await W(200);
ok('walking right back up to a zombie re-triggers a chase (v0.14: every time)', await E(() => window.__game.danger.kind === 'chase' && (window.__game.danger.state === 'warn' || window.__game.danger.state === 'active')));

// idling next to a zombie after the grace is caught, wakes infected at the medic
await E(() => { const d = window.__game.danger; d.stop(); d.auto = false; d.cool = 0; window.__game.ctx.S.infected = false; window.__game.UI.fade(false); window.__game.ctx.Narrator.stop(); const z = window.__game.ctx.infected[0].pos; window.__game.teleport(z.x + 2.3, z.z, 0); d.start('chase'); });
const idle = await E(({ steps, dt }) => {
  const G = window.__game, ctx = G.ctx, d = G.danger, p = ctx.hero.pos;
  for (let i = 0; i < steps; i++) {
    d.update(dt, ctx); for (const z of ctx.infected) z.update(dt, p);
    if (d.state === 'down') return { state: d.state, i, age: d.age, infected: !!ctx.S.infected };
  }
  return { state: d.state, age: d.age, infected: !!ctx.S.infected };
}, { steps: 200, dt: 0.05 });
ok('standing still after the grace gets caught', idle.state === 'down' && idle.infected, JSON.stringify(idle));
{ const t0 = Date.now(); while (Date.now() - t0 < 5000 && (await E(() => { const p = window.__game.hero.pos, m = window.__game.ctx.area.medic; return Math.hypot(p.x - m.x, p.z - m.z); })) > 6) await W(150); }
const woke = await E(() => { const p = window.__game.hero.pos, m = window.__game.ctx.area.medic; return { d: Math.hypot(p.x - m.x, p.z - m.z), narr: window.__game.ctx.Narrator.id, inf: !!window.__game.ctx.S.infected }; });
ok('catch wakes at the medic still sick (chase_down)', woke.d < 6 && woke.narr === 'chase_down' && woke.inf, JSON.stringify(woke));
if (process.env.SHOTS) { await E(() => { window.__game.UI.fade(false); window.__game.teleport(window.__game.ctx.area.medic.x, window.__game.ctx.area.medic.z + 3, Math.PI); window.__game.controls.dist = 4.4; }); await W(800); await page.screenshot({ path: `${OUT}/18-chase-caught.png` }); }

// safe land (camp) ends the chase without a catch; a chase never times out
await E(() => { window.__game.danger.stop(); window.__game.ctx.S.infected = false; window.__game.UI.fade(false); window.__game.ctx.Narrator.stop(); window.__game.teleport(-64, 20, 0); window.__game.danger.start('chase'); });
await E(() => { window.__game.teleport(0, 92, 0); }); await tick(10);
const land = await E(() => ({ state: window.__game.danger.state, kind: window.__game.danger.kind, narr: window.__game.ctx.Narrator.id }));
ok('reaching camp / safe land ends the chase safely', (land.state === 'idle' || land.state === 'hide') && land.narr === 'chase_safe', JSON.stringify(land));
await E(() => { window.__game.danger.stop(); window.__game.teleport(-64, 22, 0); window.__game.ctx.Narrator.stop(); window.__game.danger.start('chase'); const d = window.__game.danger; d.age = 80; d.state = 'active'; }); await tick(12);
const noTime = await E(() => ({ state: window.__game.danger.state, kind: window.__game.danger.kind }));
ok('a chase does not time out the way a storm does', noTime.kind === 'chase' && noTime.state !== 'down' && noTime.state !== 'idle', JSON.stringify(noTime));
await E(() => { window.__game.danger.stop(); window.__game.danger.auto = false; window.__game.UI.fade(false); });
await goWorld();

// ---- puppy: pin, bark, follow, vet tent ----
await E(() => { window.__game.teleport(1.5, 87, 0); window.__game.ctx.Narrator.stop(); window.__game.puppy.start(); }); await W(500);
const beam = await E(() => { const p = window.__game.puppy; window.__game.guide.present(0.05, window.__game.ctx); return { mark: !!(p.mark && p.mark.visible), beam: !!(p.mark && p.mark.userData.beam), hud: document.querySelector('#puphud').classList.contains('on'), x: !!document.querySelector('#puphud .x'), trail: !!(window.__game.guide.debug() && window.__game.guide.debug().id === 'puppy'), ptr: document.querySelector('#guideptr').classList.contains('on') }; });
ok('puppy mission has a tall sky beam, cancel X, and a guidance trail', beam.mark && beam.beam && beam.hud && beam.x && beam.trail && beam.ptr, JSON.stringify(beam));
await E(() => document.querySelector('#puphud .x').click()); await W(400);
const cancelled = await E(() => { window.__game.guide.present(0.05, window.__game.ctx); const p = window.__game.puppy, P = { x: -36, z: 70 }; return { state: p.state, back: Math.hypot(p.root.position.x - P.x, p.root.position.z - P.z) < 2, hud: document.querySelector('#puphud').classList.contains('on'), narr: window.__game.ctx.Narrator.id, guide: !!(window.__game.guide.debug() && window.__game.guide.debug().id === 'puppy') }; });
ok('X cancels the puppy mission and sends it home', cancelled.state === 'wait' && cancelled.back && !cancelled.hud && cancelled.narr === 'pup_cancel' && !cancelled.guide, JSON.stringify(cancelled));
await E(() => { window.__game.ctx.Narrator.stop(); window.__game.puppy.tryStart(true); }); await W(300);
ok('puppy mission can be started again after a cancel', await E(() => window.__game.puppy.state === 'seek'));
ok('puppy intro + map pin + HUD arrow', await E(() => (window.__game.ctx.Narrator.id === 'pup_intro' || window.__game.puppy.state === 'seek') && document.querySelector('#puphud').classList.contains('on') && !!document.querySelector('#mo-map .pin[data-id="puppy"], .pin.puppin, #mo-map .pin[aria-label="paw"], #mo-map .pin[data-id="paw"]') || !!document.querySelector('#mo-map .pin[data-id="puppy"]')));
const pinOk = await E(() => !!document.querySelector('#mo-map .pin[data-id="puppy"]') || !!document.querySelector('#mo-map .pin[aria-label="puppy"]') || [...document.querySelectorAll('#mo-map .pin')].some(e => /paw|puppy/.test(e.dataset.id || e.getAttribute('aria-label') || '')));
ok('paw pin is on the map', pinOk);
await E(() => window.__game.teleport(-36, 70.6, 0));
await tick(20);
{ const t0 = Date.now(); while (Date.now() - t0 < 3000 && (await E(() => window.__game.puppy.state)) !== 'follow') await W(150); }
ok('walk up -> puppy follows', await E(() => window.__game.puppy.state === 'follow' && (window.__game.ctx.Narrator.id === 'pup_found' || window.__game.ctx.Narrator.id === 'pup_home')));
await E(() => { window.__game.teleport(-20, 94.5, 0); const p = window.__game.puppy.root.position; p.set(-20, p.y, 94.8); }); await W(800);
const home = await E(() => ({ state: window.__game.puppy.state, narr: window.__game.ctx.Narrator.id, pts: window.__game.ctx.points.has('puppy_rescue'), mission: window.__game.ranks.missions.has('puppy') }));
ok('arrive at vet tent -> rescued, points, mission', home.state === 'done' && home.narr === 'pup_home' && home.pts && home.mission, JSON.stringify(home));
if (process.env.SHOTS) { await E(() => { window.__game.teleport(-18, 88.5, 0); window.__game.controls.dist = 5; }); await W(1000); await page.screenshot({ path: `${OUT}/19-puppy.png` }); }

// ---- ranks: enough points -> Scout badge ----
await E(() => { const p = window.__game.ctx.points; for (let i = 0; i < 8; i++) p.add('rank_test_' + i, 10); window.__game.ranks.check(); });
await W(500);
ok('40+ points -> Scout badge on HUD', await E(() => document.querySelector('#rankbadge').dataset.id === 'scout' && window.__game.ranks.current() === 'scout'));

// ---- loot respawns inside a building ----
const loot = await E(async () => {
  const G = window.__game, b = G.ctx.area.buildings[0];
  G.indoors.goIn(b, true); await new Promise(r => setTimeout(r, 200));
  const it = G.indoors.cur && G.indoors.cur.it; if (!it || !it.items.length) return { no: true, cur: !!G.indoors.cur };
  const item = it.items[0], before = item.root.visible, id0 = item.id;
  G.ctx.place(item.x, item.z, 0);
  for (let i = 0; i < 8; i++) G.indoors.update(0.2, G.ctx);
  const taken = !item.root.visible && !!item.takenAt;
  item.takenAt = G.indoors.t - 160; G.indoors.update(0.2, G.ctx);
  const back = item.root.visible && item.id !== id0;
  G.indoors.leaveRealm(true); G.teleport(1.5, 87, 0);
  return { before, taken, back, id0, id1: item.id, n: it.items.length };
});
ok('building loot hides when taken and respawns with a new id', loot.taken && loot.back, JSON.stringify(loot));

// ---- unvoiced lines still show a caption (no stall) ----
await E(() => window.__game.ctx.Narrator.play('storm_warn', { prio: 9 })); await W(300);
ok('unvoiced line shows its caption', await E(() => document.querySelector('#caption').classList.contains('on') && /siren/.test(document.querySelector('#caption').textContent)));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
