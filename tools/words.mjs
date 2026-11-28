// Tap-to-read-and-spell word signs. usage: node tools/words.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(400);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

const n = await E(() => window.__game.ctx.words.marks.length);
ok('word signs are placed around the world', n >= 12, 'n=' + n);

await E(() => { window.__game.teleport(3.2, 91, 0); window.__game.ctx.Narrator.stop(); window.__game.ctx.words.show(window.__game.ctx.words.marks.find(m => m.w.id === 'camp').w); });
await W(300);
const card = await E(() => ({ on: document.querySelector('#wordov').classList.contains('on'), letters: [...document.querySelectorAll('#wordov .wo-l')].map(e => e.textContent).join(''), narr: window.__game.ctx.Narrator.id }));
ok('tapping CAMP opens a card, reads and spells the word', card.on && card.letters === 'CAMP' && card.narr === 'word_camp', JSON.stringify(card));

await E(() => document.querySelector('#wordov .wo-l').click());
await W(250);
const let_ = await E(() => window.__game.ctx.Narrator.id);
ok('tapping a letter plays that letter', let_ === 'letter_c', let_);

await E(() => document.querySelector('#wordov .wo-x').click());
ok('the word card can be closed', await E(() => !document.querySelector('#wordov').classList.contains('on')));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
