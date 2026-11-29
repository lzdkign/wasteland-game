// v0.14: a zombie chase ALWAYS starts within ~10 ft (3 m) of a zombie, whatever he's doing; only a mini-game,
// a full-screen card, a safe zone or being inside (the lab / a ruin) stops it. usage: node tools/chase.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
let fails = 0; const ok = (name, cond, info) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, info ?? ''); };
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(900);
await E(() => { localStorage.removeItem('wasteland.v1'); const G = window.__game; G.ctx.points.reset(); G.ctx.Narrator.stop(); G.danger.auto = false; });
// helpers in the page: reset everything to calm, then walk up to zombie #k (real hero physics, full game loop step)
await E(() => {
  const G = window.__game, d = G.danger, ctx = G.ctx;
  window.__calm = () => { if (ctx.realm !== 'world' && ctx.realmOwner) ctx.realmOwner.leaveRealm(true); if (G.active) G.active.stop(ctx, true); d.clear(true); d.cool = 0; d.wait = 9999; d.auto = true; ctx.S.infected = false; G.UI.fade(false); ctx.Narrator.stop(); };
  window.__zeds = () => ctx.infected.filter(z => !(d.wave || []).includes(z)).map((z, i) => i).filter(i => { const z = ctx.infected[i]; G.teleport(z.pos.x + 6, z.pos.z, 0); return !d.chaseBlock(ctx); });
  // start 6 m away and walk straight at the zombie until a chase starts (or we're on top of it)
  window.__approach = (k) => {
    const z = ctx.infected[k], p = G.hero.pos; G.teleport(z.pos.x + 6, z.pos.z + .5, -Math.PI / 2); let closest = 99;
    for (let i = 0; i < 160; i++) {
      const dx = z.pos.x - p.x, dz = z.pos.z - p.z, dist = Math.hypot(dx, dz) || 1; closest = Math.min(closest, dist);
      if (d.kind === 'chase' && (d.state === 'warn' || d.state === 'active')) return { chase: true, at: +dist.toFixed(2), i, state: d.state };
      G.step(1, .05, dist > .9 ? { x: dx / dist * 2.6, z: dz / dist * 2.6 } : { x: 0, z: 0 });
    }
    return { chase: false, closest: +closest.toFixed(2), state: d.state, kind: d.kind, block: d.chaseBlock(ctx) };
  };
});
const zeds = await E(() => window.__zeds());
ok('there are zombies out in the open to test with', zeds.length >= 2, JSON.stringify(zeds));
const K = i => zeds[i % zeds.length];

// 1) plain: 5 approaches in a row (each after a calm reset) -> a chase every time, within ~3 m
for (let i = 0; i < 5; i++) { const r = await E(([k]) => { window.__calm(); return window.__approach(k); }, [K(i)]); ok(`plain approach #${i + 1} -> chase`, r.chase && r.at <= 3.05, JSON.stringify(r)); }
// 2) Geiger tool out
let r = await E(([k]) => { window.__calm(); const b = document.querySelector('#gtoolbtn'); if (!b.classList.contains('on')) b.click(); const on = b.classList.contains('on'); const res = window.__approach(k); if (b.classList.contains('on')) b.click(); return { on, ...res }; }, [K(0)]);
ok('Geiger counter out -> chase', r.on && r.chase, JSON.stringify(r));
// 3) during a radiation storm (the chase takes over)
r = await E(([k]) => { window.__calm(); const d = window.__game.danger; const k0 = window.__game.hero.pos.clone(); d.start('storm'); const st = d.kind; const res = window.__approach(k); return { st, ...res }; }, [K(1)]);
ok('during a storm -> chase', r.st === 'storm' && r.chase, JSON.stringify(r));
// 4) right after a chase ends (hide -> all clear): zombies shuffle back, and walking up again chases again
for (let i = 0; i < 3; i++) {
  r = await E(([k]) => { window.__calm(); const G = window.__game, d = G.danger; const a = window.__approach(k); d.succeed(); d.allClear(); const z = G.ctx.infected[k], back = Math.hypot(z.pos.x - G.hero.pos.x, z.pos.z - G.hero.pos.z); const b = window.__approach(k); return { first: a.chase, back: +back.toFixed(1), again: b.chase, cool: d.cool, b }; }, [K(i)]);
  ok(`chase -> all clear -> walk up again #${i + 1} -> chase again (no cooldown)`, r.first && r.back >= 6.9 && r.again, JSON.stringify(r));
}
// right after being caught (down) and waking at the medic
r = await E(async ([k]) => { window.__calm(); const G = window.__game, d = G.danger; window.__approach(k); d.down(); await new Promise(r => setTimeout(r, 1500)); G.ctx.S.infected = false; d.clear(true); return window.__approach(k); }, [K(0)]);
ok('after being caught -> next approach chases again', r.chase, JSON.stringify(r));
// 5) mid-mission: scavenger hunt running, puppy mission running
r = await E(([k]) => { window.__calm(); const H = window.__game.hunt; H.start(); H.ov.classList.remove('on'); const on = H.on; const res = window.__approach(k); return { on, ...res }; }, [K(1)]);
ok('mid scavenger hunt -> chase', r.on && r.chase, JSON.stringify(r));
r = await E(([k]) => { window.__calm(); const P = window.__game.puppy; P.start(); const st = P.state; const res = window.__approach(k); return { st, ...res }; }, [K(2)]);
ok('mid puppy rescue -> chase', (r.st === 'seek' || r.st === 'follow' || r.st === 'wait') && r.chase, JSON.stringify(r));
// 6) different zombies, back to back
for (const k of zeds.slice(0, 6)) { r = await E(([k]) => { window.__calm(); return window.__approach(k); }, [k]); ok(`zombie #${k} -> chase`, r.chase, JSON.stringify(r)); }

// ---- the only exceptions ----
r = await E(() => { window.__calm(); const G = window.__game, ctx = G.ctx, g = G.GAMES.find(g => g.id === 'soup'); G.teleport(g.pos.x + 1, g.pos.z + 1, 0); G.startGame('soup'); const act = !!G.active; const z = ctx.infected[0], old = z.pos.clone(); const out = []; for (let i = 0; i < 30; i++) { z.pos.set(G.hero.pos.x + 1.5, z.pos.y, G.hero.pos.z); G.step(1); out.push(G.danger.kind); } const res = { act, still: !!G.active, kind: G.danger.kind, block: G.danger.chaseBlock(ctx) }; z.pos.copy(old); z.fig.root.position.copy(old); if (G.active) G.active.stop(ctx, true); return res; });
ok('mini-game screen open -> no chase', r.act && r.kind !== 'chase', JSON.stringify(r));
r = await E(() => { window.__calm(); const G = window.__game, ctx = G.ctx; G.teleport(1.5, 88, 0); const z = ctx.infected[0], old = z.pos.clone(); z.pos.set(2.5, z.pos.y, 88); G.step(30); const res = { block: G.danger.chaseBlock(ctx), kind: G.danger.kind }; z.pos.copy(old); z.fig.root.position.copy(old); return res; });
ok('safe zone (camp) -> no chase even with a zombie right there', r.block === 'safe' && r.kind !== 'chase', JSON.stringify(r));
r = await E(async () => { window.__calm(); const G = window.__game, ctx = G.ctx, L = G.GAMES.find(g => g.id === 'bunker').lab; ctx.save.bunkerOpen = true; L.goIn(true); const z = ctx.infected[0], old = z.pos.clone(); z.pos.set(G.hero.pos.x + 1.5, z.pos.y, G.hero.pos.z); G.step(30); const res = { realm: ctx.realm, kind: G.danger.kind }; z.pos.copy(old); z.fig.root.position.copy(old); L.leaveRealm(true); return res; });
ok('inside the lab -> no chase', r.realm === 'bunker' && r.kind !== 'chase', JSON.stringify(r));
console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none'); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close();
