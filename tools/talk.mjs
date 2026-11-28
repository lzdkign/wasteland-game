// Tap-to-talk: crews, medic, vet, indoor guards. usage: node tools/talk.mjs
import { chromium, devices } from '/workspace/museum-tools/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ ...devices['iPhone 14 Pro landscape'], hasTouch: false, isMobile: false });
const page = await context.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => (m.type() === 'error' || /no line/.test(m.text())) && errs.push(m.text()));
const ok = (name, cond, info) => console.log(cond ? 'PASS' : 'FAIL', name, info ?? '');
const E = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
await page.goto(process.env.URL || 'http://localhost:8817/'); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await page.click('#enter', { force: true }); await W(500);
await E(() => { localStorage.removeItem('wasteland.v1'); window.__game.ctx.points.reset(); window.__game.ctx.Narrator.stop(); window.__game.danger.auto = false; });

const counts = await E(() => {
  const T = window.__game.crews[0].constructor === window.__game.crews[0].constructor && null;
  const kinds = {};
  for (const c of window.__game.crews) kinds[(c.medic && 'med') || (c.vet && 'vet') || (c.ring && c.ring.id) || 'x'] = true;
  return { vet: !!window.__game.crews.find(c => c.vet), medic: !!window.__game.crews.find(c => c.medic), kinds: Object.keys(kinds), talkTo: typeof window.__game.talkTo };
});
ok('a vet NPC is in the camp, plus a medic', counts.vet && counts.medic, JSON.stringify(counts));

const speak = (who) => E((who) => {
  window.__game.ctx.Narrator.stop();
  const id = window.__game.talkTo(who);
  const c = who === 'medic' ? window.__game.crews.find(x => x.medic) : who === 'vet' ? window.__game.crews.find(x => x.vet) : window.__game.crews.find(x => x.ring && x.ring.id === who);
  return { id, narr: window.__game.ctx.Narrator.id, bub: document.querySelector('#talkbub')?.classList.contains('on') || document.querySelector('#talkbub')?.style.display !== 'none', talkT: c && c.talkT, warnT: c && c.warnT, cap: document.querySelector('#caption').classList.contains('on') };
}, who);

// stand near the medic
await E(() => { const m = window.__game.ctx.area.medic; window.__game.teleport(m.x, m.z + 2.2, Math.PI); }); await W(200);
const med = await speak('medic');
ok('tapping the medic plays a voiced line + caption/bubble + a wave', !!(med.id && /^talk_med/.test(med.id || med.narr)) && (med.cap || med.bub) && med.talkT > 0, JSON.stringify(med));

const seen = new Set([med.id || med.narr]);
let repeat = false;
for (let i = 0; i < 4; i++) {
  await W(200);
  const r = await speak('medic');
  if (seen.has(r.id || r.narr)) { repeat = true; break; }
  seen.add(r.id || r.narr);
}
ok('medic phrases rotate with no immediate repeat (3–5 lines)', !repeat && seen.size >= 3, JSON.stringify([...seen]));

await E(() => window.__game.teleport(-19.2, 91.5, 0)); await W(200);
const vet = await speak('vet');
ok('tapping the vet plays a unique vet line', /^talk_vet/.test(vet.id || vet.narr) && (vet.cap || vet.bub), JSON.stringify(vet));

// a Level C gate crew
const gate = await E(() => {
  const c = window.__game.crews.find(x => x.ring && x.ring.id === 'C');
  if (!c) return { no: true };
  window.__game.teleport(c.pos.x, c.pos.z + 2, Math.PI);
  window.__game.ctx.Narrator.stop();
  const id = c.talk(window.__game.ctx);
  return { id, narr: window.__game.ctx.Narrator.id, cap: document.querySelector('#caption').classList.contains('on') };
});
ok('tapping a gate crew plays a Level C line', /^talk_C/.test(gate.id || gate.narr) && gate.cap, JSON.stringify(gate));

// indoor guard: walk into the first building
const indoor = await E(async () => {
  const G = window.__game, b = G.ctx.area.buildings[0];
  G.indoors.goIn(b, true);
  await new Promise(r => setTimeout(r, 250));
  G.ctx.Narrator.stop();
  const id = G.talkTo('indoor');
  const cap = document.querySelector('#caption').classList.contains('on');
  G.indoors.leaveRealm(true); G.UI.fade(false); G.teleport(1.5, 87, 0);
  return { id, narr: G.ctx.Narrator.id, cap };
});
ok('tapping an indoor guard plays an inside line', /^talk_in/.test(indoor.id || indoor.narr) && indoor.cap, JSON.stringify(indoor));

console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
await browser.close();
