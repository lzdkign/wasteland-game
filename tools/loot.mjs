// Visible collectibles must always be pickable — including after respawn, re-enter, reload, medic wake,
// back-room items, and Dark Grass treasures. usage: node tools/loot.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(400);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

const collectAll = () => E(() => {
  const G = window.__game, it = G.indoors.cur && G.indoors.cur.it;
  if (!it) return { no: true };
  const before = G.ctx.points.score;
  let got = 0, stuck = 0, vis = 0;
  for (const i of it.items) {
    if (!i.root.visible) continue;
    vis++;
    const id0 = i.id, pts0 = G.ctx.points.score;
    G.ctx.place(i.x, i.z, 0);
    for (let n = 0; n < 8; n++) G.indoors.update(0.1, G.ctx);
    if (G.ctx.points.score > pts0 || !i.root.visible || G.indoors.popping.some(q => q.root === i.root)) got++;
    else if (i.root.visible) stuck++;
  }
  return { vis, got, stuck, before, after: G.ctx.points.score, ids: it.items.map(i => i.id) };
});

// A: first visit, wear Level A so back-room items behind guards are reachable
await E(() => window.__game.wear('A'));
const b0 = await E(() => window.__game.ctx.area.buildings[0]);
await E(() => { const b = window.__game.ctx.area.buildings[0]; window.__game.indoors.goIn(b, true); });
await W(200);
const first = await collectAll();
ok('first visit: every visible item in a building is collectible', first.vis >= 1 && first.stuck === 0 && first.got === first.vis, JSON.stringify(first));

// B: leave, wait out the respawn, re-enter — items come back and can be taken again
await E(() => { window.__game.indoors.t += 160; window.__game.indoors.leaveRealm(true); window.__game.UI.fade(false); });
await E(() => { const b = window.__game.ctx.area.buildings[0]; window.__game.indoors.goIn(b, true); });
await W(150);
const reenter = await collectAll();
ok('after leaving, waiting, and re-entering: respawned items are pickable', reenter.vis >= 1 && reenter.stuck === 0 && reenter.got === reenter.vis, JSON.stringify(reenter));

// C: simulate a reload (new interior, same localStorage points.got) — the classic stuck-item bug
await E(() => {
  const G = window.__game, b = G.ctx.area.buildings[0], it = G.indoors.cur && G.indoors.cur.it;
  G.indoors.leaveRealm(true); G.UI.fade(false);
  if (it && it.group) G.scene.remove(it.group);
  G.indoors.cache.delete(b.id);
});
await E(() => { const b = window.__game.ctx.area.buildings[0]; window.__game.indoors.goIn(b, true); });
await W(150);
const reload = await collectAll();
ok('after a reload (fresh interior, saved points): visible items are still pickable', reload.vis >= 1 && reload.stuck === 0 && reload.got === reload.vis, JSON.stringify(reload));

// D: guarded back-room building (index 3 has a guard)
const back = await E(() => {
  const G = window.__game;
  G.indoors.leaveRealm(true); G.UI.fade(false); G.wear('A');
  const b = G.ctx.area.buildings.find(x => x.guard) || G.ctx.area.buildings[3];
  G.indoors.goIn(b, true);
  const it = G.indoors.cur.it;
  const behind = it.items.filter(i => i.room != null && it.guard && i.room !== undefined);
  // collect every visible item, including those in the guarded room
  let got = 0, stuck = 0, vis = 0;
  for (const i of it.items) {
    if (!i.root.visible) continue;
    vis++;
    const pts0 = G.ctx.points.score;
    G.ctx.place(i.x, i.z, 0);
    // the guard steps aside because we are in Level A
    for (let n = 0; n < 10; n++) G.indoors.update(0.1, G.ctx);
    if (G.ctx.points.score > pts0 || !i.root.visible || G.indoors.popping.some(q => q.root === i.root)) got++;
    else stuck++;
  }
  return { id: b.id, vis, got, stuck, rooms: it.items.map(i => i.room), guard: !!it.guard };
});
ok('back-room items behind a Level A guard are collectible in Level A', back.vis >= 1 && back.stuck === 0 && back.got === back.vis, JSON.stringify(back));

// E: medic wake (storm down) then return — still pickable after a simulated reload-style rebuild
await E(() => {
  const G = window.__game, b = G.ctx.area.buildings[0];
  G.indoors.leaveRealm(true);
  const old = G.indoors.cache.get(b.id); if (old && old.group) G.scene.remove(old.group); G.indoors.cache.delete(b.id);
  G.indoors.goIn(b, true);
  // leave mid-visit via a medic wake
  G.danger.auto = false; G.danger.start('storm'); G.danger.down();
});
await W(1400);
await E(() => { window.__game.UI.fade(false); window.__game.wear('A'); const b = window.__game.ctx.area.buildings[0]; if (window.__game.ctx.realm !== 'world') window.__game.indoors.leaveRealm(true); window.__game.indoors.goIn(b, true); });
await W(200);
const afterWake = await collectAll();
ok('after a medic wake, visible items in the building are pickable', afterWake.vis >= 1 && afterWake.stuck === 0 && afterWake.got === afterWake.vis, JSON.stringify(afterWake));

// F: Dark Grass treasures — collect, force a respawn, collect again
const deep = await E(() => {
  const G = window.__game;
  if (G.ctx.realm !== 'world' && G.ctx.realmOwner) G.ctx.realmOwner.leaveRealm(true);
  G.UI.fade(false);
  G.deep.dive(true);
  G.deep.t += 1;
  // walk to the first treasure (~120 m in)
  const s = 120, x = (typeof G.deep.constructor === 'function') ? null : null;
  // use the treasure already streamed at s=120
  G.deep.stream && null;
  G.ctx.place((G.deep.treas.get('deep_0') || [...G.deep.treas.values()][0] || {}).x || -6000, -120, 0);
  G.deep.stream();
  const o0 = G.deep.treas.get('deep_0') || [...G.deep.treas.values()][0];
  if (!o0) return { no: true, keys: [...G.deep.treas.keys()] };
  const pts0 = G.ctx.points.score;
  G.ctx.place(o0.x, o0.z, 0);
  for (let n = 0; n < 10; n++) G.deep.update(0.1, G.ctx);
  const first = G.ctx.points.score > pts0;
  // finish pop and skip the respawn wait
  G.deep.t += 160; if (G.deep.took) G.deep.took['deep_0'] = G.deep.t - 160;
  // remove leftover and stream again so a new visible treasure appears
  if (o0.g && o0.g.parent) o0.g.parent.remove(o0.g);
  G.deep.treas.delete('deep_0');
  G.deep.stream();
  const o1 = G.deep.treas.get('deep_0');
  if (!o1) return { first, respawned: false, keys: [...G.deep.treas.keys()] };
  const pts1 = G.ctx.points.score, vis = !!(o1.g && o1.g.visible !== false && o1.m);
  G.ctx.place(o1.x, o1.z, 0);
  for (let n = 0; n < 10; n++) G.deep.update(0.1, G.ctx);
  const second = G.ctx.points.score > pts1;
  G.deep.leaveRealm(true); G.UI.fade(false);
  return { first, respawned: vis, second, id1: o1.id, stuck: vis && !second };
});
ok('Dark Grass: a treasure can be taken, then a respawned one can be taken too', deep.first && deep.respawned && deep.second && !deep.stuck, JSON.stringify(deep));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
