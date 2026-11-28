// DAY / NIGHT — a gentle cycle. Night stays clearly visible (moonlight + a boosted ambient fill).
// A big picture flashlight button adds a soft cone in front of the explorer. Applied last among
// world lighting so it can also fold in the radiation-storm tint and Firefly Meadow dusk.
import * as THREE from 'three';
import { iconURL } from '../icons.js';
import { bindPress } from '../ui.js';

const DAY = 180, DUSK = 22, NIGHT = 120, DAWN = 22, CYCLE = DAY + DUSK + NIGHT + DAWN;
const MOON = new THREE.Color(0xb8c8e8), STORM = new THREE.Color(0x3d8a3a), DUSKCOL = new THREE.Color(0x5c3a22);
const $ = s => document.querySelector(s);

const daynight = {
  id: 'daynight', t: 40, on: false, night: 0, saidNight: false, saidDay: true,
  build(ctx) {
    this.ctx = ctx;
    const flash = this.flash = new THREE.SpotLight(0xfff3c8, 0, 22, .42, .45, 1.1); flash.userData.keep = true; ctx.scene.add(flash); ctx.scene.add(flash.target);
    const fill = this.fill = new THREE.HemisphereLight(0xc8d8ff, 0x3a3a48, 0); fill.userData.keep = true; ctx.scene.add(fill);
    const btn = this.btn = document.createElement('button'); btn.id = 'flashbtn'; btn.setAttribute('aria-label', 'Flashlight');
    btn.innerHTML = `<img src="${iconURL('flashlight', { col: '#161616' })}" alt="">`; document.body.appendChild(btn);
    bindPress(btn, () => this.toggle());
    ctx.daynight = this;
  },
  // 0 = noon, 1 = midnight. dusk 180-202, night 202-322, dawn 322-344
  amount(t) {
    const x = ((t % CYCLE) + CYCLE) % CYCLE;
    if (x < DAY) return 0;
    if (x < DAY + DUSK) return (x - DAY) / DUSK;
    if (x < DAY + DUSK + NIGHT) return 1;
    return 1 - (x - DAY - DUSK - NIGHT) / DAWN;
  },
  toggle() {
    this.on = !this.on; this.btn.classList.toggle('on', this.on); this.flash.intensity = this.on ? 4 : 0; this.ctx.Sfx.click();
    this.ctx.Narrator.play(this.on ? 'flash_on' : 'flash_off', { prio: 3 });
  },
  set(night01) { // test hook: 0 day, 1 night (also jumps the clock)
    const n = Math.max(0, Math.min(1, night01));
    this.t = n >= 1 ? DAY + DUSK + 10 : n <= 0 ? 20 : DAY + DUSK * n;
    this.night = n;
  },
  update(dt, ctx) {
    this.t += dt; const n = this.night = this.amount(this.t);
    // announcements once per cycle, only out in the world, not mid mini-game
    if (ctx.started && ctx.realm === 'world' && !ctx.activeGame) {
      if (n > .6 && !this.saidNight) { this.saidNight = true; this.saidDay = false; ctx.Narrator.play('night_fall', { prio: 4 }); this.btn.classList.add('pulse'); }
      if (n < .2 && !this.saidDay) { this.saidDay = true; this.saidNight = false; ctx.Narrator.play('day_break', { prio: 3 }); this.btn.classList.remove('pulse'); }
    }
    const L = ctx.light, S = ctx.scene;
    if (ctx.realm !== 'world') { this.flash.intensity = 0; this.fill.intensity = 0; return; }
    // firefly dusk + radiation storm, read from their modes/games
    const dusk = (ctx.GAMES && (ctx.GAMES.find(g => g.id === 'firefly') || {}).dusk) || 0;
    const storm = (ctx.danger && ctx.danger.storm) || 0;
    // night: dim the sun, cool its colour, but keep a strong fill so nothing disappears
    const k = Math.max(n, dusk * .85);
    L.sun.intensity *= 1 - .78 * k; L.hemi.intensity *= 1 - .2 * k;
    S.backgroundIntensity *= 1 - .72 * k; S.environmentIntensity *= 1 - .45 * k; S.backgroundBlurriness = .35 * k;
    const gm = ctx.grass && ctx.grass.tiles[0] && ctx.grass.tiles[0].im.material; if (gm) { gm.color.setRGB(1 - .35 * k, 1 - .32 * k, 1 - .22 * k); this.grassM = gm; }
    if (!this.sun0) { this.sun0 = L.sun.color.clone(); this.hemi0 = L.hemi.color.clone(); }
    L.sun.color.copy(this.sun0).lerp(MOON, n * .85);
    L.hemi.color.copy(this.hemi0);
    if (n > .02) {
      S.fog.color.lerp(new THREE.Color(.16, .20, .32), n * .7);
      this.fill.intensity = .55 * n; this.fill.color.set(0xc8d8ff);
    } else this.fill.intensity = 0;
    if (dusk > .02) S.fog.color.lerp(DUSKCOL, dusk * .55);
    if (storm > .02) {
      S.fog.color.lerp(STORM, storm * .9); S.backgroundIntensity *= 1 - .25 * storm;
      L.sun.color.lerp(new THREE.Color(0x6adb4a), storm * .7); L.hemi.color.lerp(new THREE.Color(0x8adf70), storm * .5);
      S.fog.density += .012 * storm;
    }
    // flashlight cone, in front of the explorer (or a bit brighter at night)
    const vig = document.querySelector('#vignette');
    if (vig && storm < .15) vig.classList.toggle('night', n > .45);
    if (this.on) {
      const h = ctx.hero, y = h.heading, ox = Math.sin(y), oz = Math.cos(y);
      this.flash.position.set(h.pos.x + ox * .3, h.pos.y + 1.35, h.pos.z + oz * .3);
      this.flash.target.position.set(h.pos.x + ox * 8, h.pos.y + .4, h.pos.z + oz * 8);
      this.flash.target.updateMatrixWorld(); this.flash.intensity = 3.2 + n * 2.4;
    } else this.flash.intensity = 0;
  },
};
export default daynight;
