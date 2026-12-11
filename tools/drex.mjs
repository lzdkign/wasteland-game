// v0.15 D-Rex lab test: walk in through the lab door, the "Do not push!" warning, push the big red button,
// red lights + alarm, doors + steam, the D-Rex spawns and chases, run out into the world, hide -> chase ends,
// get caught -> soft fail at the medic tent, the lab resets so he can push again.
// usage: node tools/drex.mjs   env URL
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
let fails = 0; const ok = (name, cond, info) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, info ?? ''); };
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => {
  localStorage.removeItem('wasteland.v1'); const G = window.__game; G.ctx.points.reset(); G.ctx.Narrator.stop(); G.danger.auto = false;
  window.__L = G.GAMES.find(g => g.id === 'drexlab');
  window.__S = () => { const L = window.__L, dg = G.danger, dp = L.drexWorldPos && L.drexWorldPos(); return { st: L.state, ek: L.endKind, seq: +L.seq.toFixed(2), realm: G.ctx.realm, hero: [+G.hero.pos.x.toFixed(1), +G.hero.pos.z.toFixed(1)], drex: dp && [+dp.x.toFixed(1), +dp.z.toFixed(1)], dvis: !!(L.drex() && L.drex().root.visible), red: +(L.redK || 0).toFixed(2), door: +(L.doorK || 0).toFixed(2), steam: !!L.steamOn, alarm: !!G.ctx.Sfx._dAl, log: L.log, hud: dg.hud.className, lit: dg.lit.length, narr: G.ctx.Narrator.id, last: G.ctx.Narrator.last }; };
  window.__walk = (tx, tz, max = 400, spd = 3.0, stopRealm) => { for (let i = 0; i < max; i++) { if (stopRealm && G.ctx.realm !== stopRealm) break; const p = G.hero.pos, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < .35) break; G.step(1, .05, { x: dx / d * spd, z: dz / d * spd }); } };
  window.__until = (fn, max = 600) => { for (let i = 0; i < max; i++) { if (fn(window.__L)) return true; G.step(1, .05); } return fn(window.__L); };
});
const S = () => E(() => window.__S());

// 1) walk in through the exterior door with the joystick
const wi = await E(async () => {
  const G = window.__game, L = window.__L; const s = L.toWorld(0, 11.5), t = L.toWorld(0, 5.6);
  G.teleport(s.x, s.z, Math.PI); G.step(5); L.armed = true;
  window.__walk(t.x, t.z, 400, 2.4, 'world');
  await new Promise(r => setTimeout(r, 900)); G.step(3);
  return window.__S();
});
ok('walk into the D-Rex lab door -> inside', wi.realm === 'drexlab', JSON.stringify(wi));
ok('entry line played (drex_lab)', wi.narr === 'drex_lab' || wi.last === 'drex_lab', wi.narr + '/' + wi.last);

// 2) walk up to the pedestal -> "Do not push!"
const np = await E(() => { window.__walk(6000, 4.2, 400, 2.6); window.__game.step(3); return [window.__S(), window.__L.nearPedestal(), document.querySelector('#drexbtn').classList.contains('on')]; });
ok('walk up to the pedestal -> "Do not push!" line', np[1] && (np[0].narr === 'drex_nopush' || np[0].last === 'drex_nopush'), JSON.stringify([np[0].narr, np[0].last, np[1]]));
ok('big red button tap target shown', np[2]);

// 3) tap the button -> alarm
const btn = await page.evaluate(() => { const r = document.querySelector('#drexbtn').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await page.mouse.click(btn.x, btn.y);
let s = await E(() => { window.__game.step(2); return window.__S(); });
ok('tap the red button -> alarm starts', s.st === 'alarm', JSON.stringify(s));
const seq = await E(() => {
  const G = window.__game, L = window.__L, out = {};
  window.__until(l => l.seq >= 1.3); out.red = window.__S();
  window.__until(l => l.seq >= 3.2); out.doors = window.__S();
  window.__until(l => l.seq >= 5.2); out.steam = window.__S();
  window.__until(l => l.seq >= 6.6); out.spawn = window.__S();
  window.__until(l => l.state === 'chase', 400); out.chase = window.__S();
  return out;
});
ok('lights turn red', seq.red.red > .9, seq.red.red);
ok('alarm sounds (klaxon on)', seq.red.alarm === true);
ok('containment doors slide open', seq.doors.door > .3 && seq.steam.door > .95, [seq.doors.door, seq.steam.door]);
ok('steam rolls out', seq.steam.steam === true);
ok('D-Rex spawns (visible)', seq.spawn.dvis === true && seq.spawn.log.includes('spawn'), JSON.stringify(seq.spawn.log));
ok('chase starts + "Run to the green safe house!" line + picture cue', seq.chase.st === 'chase' && /on/.test(seq.chase.hud) && (seq.chase.narr === 'drex_safe' || seq.chase.last === 'drex_safe'), JSON.stringify([seq.chase.st, seq.chase.hud, seq.chase.narr]));

// 4) run out of the lab into the world while chased
const out = await E(async () => {
  const G = window.__game, L = window.__L;
  for (let i = 0; i < 400 && G.ctx.realm !== 'world'; i++) { const p = G.hero.pos, dx = 6000 - p.x, dz = 17 - p.z, d = Math.hypot(dx, dz) || 1; G.step(1, .05, { x: dx / d * 3.2, z: dz / d * 3.2 }); }
  for (let k = 0; k < 10 && G.ctx.realm !== 'world'; k++) await new Promise(r => setTimeout(r, 200));
  G.step(10);
  return window.__S();
});
ok('run out of the lab -> world, chase still on, D-Rex followed out', out.realm === 'world' && out.st === 'chase' && out.dvis, JSON.stringify(out));
ok('glowing hide spots lit outdoors', out.lit > 0, out.lit);

// 5) v0.17: the ONE safe house is highlighted (green beam, map pin, green picture cue, guide trail); run straight to it -> win
const hid = await E(async () => {
  const G = window.__game, L = window.__L, dg = G.danger, guide = G.ctx.guide;
  const info = { safe: L.safe && { x: +L.safe.x.toFixed(1), z: +L.safe.z.toFixed(1), kind: L.safe.kind }, lit: dg.lit.length, fx: L.safeHouse.fx.visible, pin: !!document.querySelector('#mo-map .pin.safe'), hud: dg.hud.className, pic: dg.pic.src.includes('house') || dg.pic.src.length > 0, guide: guide && guide.active() ? { id: guide.active().id, color: guide.active().color.toString(16) } : null };
  const pts0 = G.ctx.points.total ?? G.ctx.points.value ?? null;
  for (let i = 0; i < 900 && L.state === 'chase'; i++) {
    const p = G.hero.pos, s = L.safe, dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz) || 1; G.step(1, .05, { x: dx / d * 3.2, z: dz / d * 3.2 });
  }
  const a = window.__S();
  for (let i = 0; i < 300 && L.state !== 'idle'; i++) G.step(1, .05);
  const pts1 = G.ctx.points.total ?? G.ctx.points.value ?? null;
  return [a, window.__S(), info, pts0, pts1];
});
const si = hid[2];
ok('safe house chosen + highlighted (beam on, map pin, picture cue)', si.safe && si.safe.kind === 'safe' && si.fx && si.pin && /on/.test(si.hud) && si.lit === 1, JSON.stringify(si));
ok('green sparkle trail / edge pointer to the safe house', si.guide && si.guide.id === 'danger' && si.guide.color === '3dff6a', JSON.stringify(si.guide));
ok('running straight to the safe house -> chase ends with a win (drex_safe_win)', (hid[0].st === 'leaving' || hid[0].st === 'idle') && hid[0].ek === 'hide' && (hid[0].narr === 'drex_safe_win' || hid[0].last === 'drex_safe_win'), JSON.stringify([hid[0].st, hid[0].ek, hid[0].narr, hid[0].last]));
ok('safe-house highlight cleared after the win', !(await E(() => window.__L.safeHouse.fx.visible)) && !(await E(() => !!document.querySelector('#mo-map .pin.safe'))));
ok('lab resets after hiding (idle, doors closed, lights white, D-Rex hidden)', hid[1].st === 'idle' && hid[1].door < .05 && hid[1].red < .05 && !hid[1].dvis && !hid[1].alarm, JSON.stringify(hid[1]));

// 6) push again, stand still -> caught -> cutscene (grab, lift, chomp, gulp, fade) -> medic tent -> reset
const caught = await E(async () => {
  const G = window.__game, L = window.__L;
  L.goIn(true); G.step(3); G.teleport(6000, 5, Math.PI); G.step(3);
  const pushed = L.push();
  window.__until(l => l.state === 'cutscene' || l.state === 'resetting' || l.state === 'leaving', 1500);
  const a = window.__S();
  const phases = [];
  for (const t of [1.0, 1.8, 3.0, 4.3, 6.0]) { while (L.state === 'cutscene' && L.cutT < t) G.step(1, 1 / 60); phases.push({ t, st: L.state, heroVis: G.hero.fig.root.visible, chomps: L.cut ? L.cut.chomps : null, hudHidden: document.body.classList.contains('drexcut') }); }
  while (L.state === 'cutscene') G.step(1, 1 / 60);
  await new Promise(r => setTimeout(r, 800)); G.step(5);
  return [pushed, a, phases, window.__S()];
});
ok('button can be pushed again after reset', caught[0] === true);
ok('standing still -> D-Rex catches him -> catch cutscene starts', caught[1].st === 'cutscene' && caught[1].ek === 'caught', JSON.stringify(caught[1]));
const ph = caught[2];
ok('cutscene: explorer still held at the open mouth before the first chomp closes, hidden by the swallow (v0.17.2)', ph.find(p => p.t === 4.3).heroVis === true && ph.find(p => p.t === 6.0).heroVis === false, JSON.stringify(ph));
ok('cutscene: 2 chomps (v0.17.2: two slow weighty chomps)', ph.find(p => p.t === 6.0).chomps === 2, JSON.stringify(ph.map(p => p.chomps)));
ok('cutscene: HUD hidden during the cutscene', ph.every(p => p.st !== 'cutscene' || p.hudHidden));
const c2 = caught[3];
ok('caught -> funny gulp line, wakes up at the medic tent, lab reset', c2.realm === 'world' && c2.st === 'idle' && Math.hypot(c2.hero[0] + 12, c2.hero[1] - 92.7) < 4 && (c2.narr === 'drex_gulp' || c2.last === 'drex_gulp'), JSON.stringify(c2));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close();
