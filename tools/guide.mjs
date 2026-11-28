// Guidance trail + screen-edge pointer: direction must match the true target vector
// from several camera angles. usage: node tools/guide.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(600);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

const run = (from, to, yaws) => E(({ from, to, yaws }) => {
  const G = window.__game, ctx = G.ctx, g = G.guide;
  G.teleport(from.x, from.z, 0);
  g.clear(); g.set('puppy', ctx.hero.pos, { x: to.x, z: to.z }, { color: 0xff9ad2, icon: 'paw', path: [{ x: from.x, z: from.z }, { x: to.x, z: to.z }] });
  const tx = to.x - from.x, tz = to.z - from.z, tlen = Math.hypot(tx, tz) || 1;
  const views = [];
  for (const yaw of yaws) {
    ctx.controls.yaw = ctx.controls.tYaw = yaw; ctx.controls.tPitch = ctx.controls.pitch = .22; ctx.controls.update(1, ctx.hero);
    const dbg = g.present(0.05, ctx);
    const dots = (dbg.pts || []).map(p => ({ x: p.x, z: p.z, along: ((p.x - from.x) * tx + (p.z - from.z) * tz) / (tlen * tlen), off: Math.abs((p.x - from.x) * tz - (p.z - from.z) * tx) / tlen }));
    const mid = dots.filter(d => d.along > 0.08 && d.along < 0.95);
    const trailAlong = mid.length ? mid.every(d => d.along > 0 && d.off < 1.2) : false;
    const fwdX = -Math.sin(yaw), fwdZ = -Math.cos(yaw), rgtX = Math.cos(yaw), rgtZ = -Math.sin(yaw);
    const fwd = tx * fwdX + tz * fwdZ, rgt = tx * rgtX + tz * rgtZ;
    const want = Math.atan2(rgt, fwd);
    const exp = dbg.ptr && dbg.ptr.ang;
    let dAng = 0;
    if (dbg.ptr) { let d = exp - want; dAng = Math.atan2(Math.sin(d), Math.cos(d)); }
    views.push({ yaw, trailAlong, mid: mid.length, offMax: mid.reduce((m, d) => Math.max(m, d.off), 0), dest: dbg && dbg.dest, ptrAng: exp, want, dAng, behind: !!(dbg.ptr && dbg.ptr.behind) });
  }
  return { views, tlen };
}, { from, to, yaws });

// A: target due +X from (0,80). Camera yaw 0 looks -Z, so +X is screen-right.
const A = await run({ x: 0, z: 80 }, { x: 16, z: 80 }, [0, Math.PI / 2, Math.PI, -Math.PI / 2]);
const aTrail = A.views.every(v => v.trailAlong);
ok('trail stays on the true +X path for every camera yaw', aTrail, JSON.stringify(A.views.map(v => ({ yaw: +v.yaw.toFixed(2), mid: v.mid, off: +v.offMax.toFixed(2), along: v.trailAlong }))));
const aFront = A.views.find(v => v.yaw === 0);
ok('yaw 0: pointer points right at a +X target (ahead to the side)', aFront && Math.abs(aFront.dAng) < 0.5 && Math.abs(aFront.ptrAng - Math.PI / 2) < 0.6, JSON.stringify(aFront));
// other yaws: when the target is in front (not behind), the pointer must agree
const aSides = A.views.filter(v => !v.behind);
ok('pointer matches the true target vector from every facing-the-target camera', aSides.length >= 1 && aSides.every(v => Math.abs(v.dAng) < 0.5), JSON.stringify(A.views));

// B: target due -Z (camera-forward when yaw = 0) — pointer should be up
const B = await run({ x: 0, z: 80 }, { x: 0, z: 64 }, [0, Math.PI / 2]);
ok('trail stays on the true -Z path', B.views.every(v => v.trailAlong), JSON.stringify(B.views));
const bFront = B.views.find(v => v.yaw === 0);
ok('yaw 0: pointer points up at a forward (-Z) target', bFront && Math.abs(bFront.dAng) < 0.5 && Math.abs(bFront.ptrAng) < 0.6, JSON.stringify(bFront));

// C: puppy mission uses the same guide
await E(() => { window.__game.teleport(0, 80, 0); window.__game.puppy.start(); window.__game.puppy.update(0.05, window.__game.ctx); window.__game.guide.present(0.05, window.__game.ctx); });
const pup = await E(() => {
  const d = window.__game.guide.debug(), h = window.__game.hero.pos, P = { x: -36, z: 70 };
  const tx = P.x - h.x, tz = P.z - h.z, tlen = Math.hypot(tx, tz) || 1;
  const dots = (d && d.pts || []).map(p => ((p.x - h.x) * tx + (p.z - h.z) * tz) / (tlen * tlen));
  const along = dots.filter(a => a > 0.08 && a < 0.95);
  return { id: d && d.id, dest: d && d.dest, along: along.length, allAlong: along.every(a => a > 0), beam: window.__game.guide.beam.visible, hud: document.querySelector('#guideptr').classList.contains('on') };
});
ok('puppy seek: trail + beam + screen pointer toward the puppy', pup.id === 'puppy' && pup.allAlong && pup.along > 2 && pup.beam && pup.hud, JSON.stringify(pup));

// D: closet guide when you need a suit at a gate
const clo = await E(() => {
  const ctx = window.__game.ctx, c = ctx.area.closets.find(cl => cl.ring && cl.ring.id && cl.ring.id !== 'D') || ctx.area.closets[0];
  window.__game.wear('D');
  window.__game.teleport(c.ring.gate[0], c.ring.gate[1] + 2.4, Math.PI);
  window.__game.guide.clear();
  window.__game.pump(0.05);
  window.__game.guide.present(0.05, ctx);
  const d = window.__game.guide.debug();
  const dest = d && d.dest;
  const aim = dest && Math.hypot(dest.x - c.front.x, dest.z - c.front.z);
  return { id: d && d.id, dest, closet: { x: +c.front.x.toFixed(1), z: +c.front.z.toFixed(1), ring: c.ring.id }, near: aim, has: !!(d && d.path), hud: document.querySelector('#guideptr').classList.contains('on') };
});
ok('need-suit at a gate: trail aims at the changing closet', clo.id === 'closet' && clo.has && clo.hud && clo.near < 3, JSON.stringify(clo));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
