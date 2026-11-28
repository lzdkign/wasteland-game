// Bunker walk-in home: open door, interior, prize, sleep, eat, TV, pajamas. usage: node tools/home.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(500);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

await E(() => {
  const b = window.__game.GAMES.find(g => g.id === 'bunker');
  window.__game.ctx.save.bunkerOpen = true; window.__game.ctx.save.write();
  b.opening = 1; b.update(0.2, window.__game.ctx);
});
const door = await E(() => { const b = window.__game.GAMES.find(g => g.id === 'bunker'); return { open: b.door.position.x < -1, save: !!window.__game.ctx.save.bunkerOpen, home: !!b.home }; });
ok('winning leaves the bunker door open (and saved)', door.open && door.save && door.home, JSON.stringify(door));

await E(() => { const b = window.__game.GAMES.find(g => g.id === 'bunker'); b.home.goIn(true); });
await W(200);
const inside = await E(() => ({ realm: window.__game.ctx.realm, inside: window.__game.GAMES.find(g => g.id === 'bunker').home.inside, narr: window.__game.ctx.Narrator.id, bar: document.querySelector('#bunkacts').classList.contains('on') }));
ok('walking in fades to the homey bunker room', inside.realm === 'bunker' && inside.inside && inside.bar && inside.narr === 'bunker_inside', JSON.stringify(inside));

// prize
const prize = await E(() => {
  const home = window.__game.GAMES.find(g => g.id === 'bunker').home;
  const s = home.room.spots.find(x => x.act === 'prize');
  window.__game.ctx.place(s.x, s.z, 0);
  home.update(0.2, window.__game.ctx);
  return { got: !!window.__game.ctx.save.bunkerPrize, pts: window.__game.ctx.points.has('bunker_prize'), narr: window.__game.ctx.Narrator.id, hidden: !home.room.gold.visible };
});
ok('the golden GP-5 prize can be collected', prize.got && prize.pts && prize.hidden, JSON.stringify(prize));

// sleep -> morning
await E(() => { window.__game.daynight.set(1); window.__game.ctx.Narrator.stop(); window.__game.GAMES.find(g => g.id === 'bunker').home.doAct('sleep'); });
await W(3200);
const slept = await E(() => ({ night: +window.__game.daynight.night.toFixed(2), narr: window.__game.ctx.Narrator.id, fade: document.querySelector('#fade').classList.contains('on'), sleeping: window.__game.GAMES.find(g => g.id === 'bunker').home.sleeping }));
ok('sleeping in a bunk skips to morning with Good morning!', slept.night === 0 && slept.narr === 'bunker_morning' && !slept.sleeping, JSON.stringify(slept));

// eat
await E(() => { window.__game.ctx.Narrator.stop(); window.__game.GAMES.find(g => g.id === 'bunker').home.doAct('eat'); });
await W(200);
ok('eat opens a picture picker', await E(() => document.querySelector('#bunkereat').classList.contains('on')));
await E(() => document.querySelector('#bunkereat button[data-id="apple"]').click());
await W(400);
const ate = await E(() => ({ pts: window.__game.ctx.points.has('bunker_eat_apple'), narr: window.__game.ctx.Narrator.id, ov: document.querySelector('#bunkereat').classList.contains('on') }));
ok('tapping a food picture eats it for a small bonus', ate.pts && ate.narr === 'bunker_yum_apple' && !ate.ov, JSON.stringify(ate));

// TV
await E(() => { window.__game.ctx.Narrator.stop(); window.__game.GAMES.find(g => g.id === 'bunker').home.doAct('tv'); });
await W(200);
ok('Hazmat TV turns on', await E(() => window.__game.GAMES.find(g => g.id === 'bunker').home.tvOn && window.__game.ctx.Narrator.id === 'bunker_tv'));

// pajamas + leave restores suit
await E(() => { window.__game.wear('C'); window.__game.ctx.Narrator.stop(); window.__game.GAMES.find(g => g.id === 'bunker').home.doAct('pj'); });
await W(200);
const pj = await E(() => window.__game.hero.suit);
ok('pajamas can be put on inside the bunker', pj === 'P');
await E(() => { window.__game.GAMES.find(g => g.id === 'bunker').home.leaveRealm(false); window.__game.UI.fade(false); });
await W(200);
const after = await E(() => ({ suit: window.__game.hero.suit, realm: window.__game.ctx.realm, narr: window.__game.ctx.Narrator.id }));
ok('leaving the bunker swaps pajamas back to the last suit', after.suit === 'C' && after.realm === 'world', JSON.stringify(after));

// door still open after leaving
ok('the door is still open when you come back out', await E(() => { const b = window.__game.GAMES.find(g => g.id === 'bunker'); return !!window.__game.ctx.save.bunkerOpen && b.door.position.x < -1; }));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
