// Handheld Geiger counter tool. usage: node tools/geigertool.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(400);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

ok('Geiger button is on the HUD', await E(() => !!document.querySelector('#gtoolbtn')));
await E(() => { window.__game.teleport(0, 92, 0); document.querySelector('#gtoolbtn').click(); });
await W(300);
const on = await E(() => { const g = window.__game.ctx.geigertool; g.update(0.3, window.__game.ctx); return { on: g.on, dial: document.querySelector('#gtooldial').classList.contains('on'), narr: window.__game.ctx.Narrator.id, heat: +g.heat.toFixed(3) }; });
ok('tapping the button takes the counter out (dial + line)', on.on && on.dial && on.narr === 'geiger_out', JSON.stringify(on));

await E(() => { window.__game.wear('A'); window.__game.teleport(64, 22, 0); const g = window.__game.ctx.geigertool; for (let i = 0; i < 20; i++) g.update(0.1, window.__game.ctx); });
const hot = await E(() => ({ heat: +window.__game.ctx.geigertool.heat.toFixed(3), narr: window.__game.ctx.Narrator.id }));
ok('the needle jumps and it can warn near the reactor / red zone', hot.heat > 0.6, JSON.stringify(hot));

await W(500);
await E(() => { document.querySelector('#gtoolbtn').click(); });
await W(300);
const off = await E(() => ({ on: window.__game.ctx.geigertool.on, dial: document.querySelector('#gtooldial').classList.contains('on'), narr: window.__game.ctx.Narrator.id }));
ok('tapping again puts it away and it goes silent', !off.on && !off.dial && off.narr === 'geiger_away', JSON.stringify(off));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
