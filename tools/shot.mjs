// Headless screenshots (like the museum's shot.mjs). usage: node tools/shot.mjs '[{"name":"x","eval":"...","wait":2000}]'
// env: URL (default http://localhost:8817/), DEV=desk|ipad|phone, OUT dir, Q query string
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
import fs from 'fs';
const views = JSON.parse(process.argv[2] || '[]'), OUT = process.env.OUT || '/workspace/wasteland-tools/shots'; fs.mkdirSync(OUT, { recursive: true });
const device = process.env.DEV === 'desk' ? { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } : process.env.DEV === 'ipad' ? { ...devices['iPad Pro 11 landscape'] } : { ...devices['iPhone 14 Pro landscape'] };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(device); const page = await ctx.newPage();
const errs = []; page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); if (process.env.LOG) console.log('console:', m.text()); });
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
const t0 = Date.now();
await page.goto((process.env.URL || 'http://localhost:8817/') + (process.env.Q || ''));
await page.waitForFunction(() => window.__ready || document.querySelector('#loadstate').dataset.t.startsWith('Error'), null, { timeout: 300000 });
console.log('ready in', (Date.now() - t0) / 1000, 's', await page.evaluate(() => document.querySelector('#loadstate').dataset.t));
if (process.env.INTRO) await page.screenshot({ path: `${OUT}/intro.png` });
await page.click('#enter', { force: true }); await page.waitForTimeout(1200);
for (const v of views) {
  if (v.eval) { const r = await page.evaluate(v.eval); if (r !== undefined) console.log(v.name, 'eval ->', JSON.stringify(r)); }
  if (v.steps) for (const s of v.steps) { await page.evaluate(s.eval); await page.waitForTimeout(s.wait || 500); }
  await page.waitForTimeout(v.wait || 2500);
  if (v.name) { await page.screenshot({ path: `${OUT}/${v.name}.png` }); console.log('shot', v.name, await page.evaluate(() => [window.__game.hero.pos.toArray().map(n => n.toFixed(1)).join(','), (window.__fps || 0).toFixed(1), window.__game.hero.suit])); }
  if (v.check) console.log(v.name || 'check', '->', JSON.stringify(await page.evaluate(v.check)));
}
console.log('ERRORS:', errs.length ? [...new Set(errs)].slice(0, 25).join('\n') : 'none');
await browser.close();
