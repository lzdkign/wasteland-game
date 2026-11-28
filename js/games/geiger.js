// Geiger Hunt (working): a glowing crate is buried somewhere in the field. The Geiger counter clicks faster the
// closer the explorer gets; dig with the shovel (or say "dig") when it's clicking like crazy. Find 3 crates to win.
import * as THREE from 'three';
import { beacon } from './marker.js';
import { model } from '../assets.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
import { iconURL } from '../icons.js';

const AREA = { x: 47, z: 76, r: 9.5 }, ROUNDS = 3, DIG_R = 1.9;
export default {
  id: 'geiger', icon: 'geiger', color: '#9fdc6a', pos: { x: 38.5, z: 81 }, narr: 'game_geiger', radius: 3.2,
  build(ctx) {
    const { scene } = ctx;
    this.marker = beacon(scene, this.pos.x, this.pos.z, 'geiger', this.color);
    // field boundary: stakes with little yellow flags
    const stakeG = new THREE.CylinderGeometry(.025, .025, .9, 5); stakeG.translate(0, .45, 0);
    const flagG = new THREE.PlaneGeometry(.22, .14); flagG.translate(.12, .8, 0);
    const n = 18, st = new THREE.InstancedMesh(stakeG, M.paint(0x6b5a44, .8), n), fl = new THREE.InstancedMesh(flagG, new THREE.MeshStandardMaterial({ color: 0xf2c318, side: THREE.DoubleSide, roughness: .8 }), n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = AREA.x + Math.cos(a) * (AREA.r + 1.5), z = AREA.z + Math.sin(a) * (AREA.r + 1.5); m4.compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - .5) * .15, a, (Math.random() - .5) * .15)), new THREE.Vector3(1, 1, 1)); st.setMatrixAt(i, m4); fl.setMatrixAt(i, m4); }
    st.castShadow = true; scene.add(st, fl);
    // the crate that pops out of the ground
    this.crate = new THREE.Group(); const c = model('old_military_crate'); this.crate.add(c); this.crate.visible = false; scene.add(this.crate);
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const g = glowC.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(160,255,120,1)'); gr.addColorStop(1, 'rgba(160,255,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.glow.scale.setScalar(2.6); this.crate.add(this.glow);
    this.holes = []; this.holeMat = new THREE.MeshStandardMaterial({ color: 0x3b2e22, roughness: 1, transparent: true, opacity: .85, depthWrite: false });
    // HUD device
    const el = this.el = document.createElement('div'); el.id = 'geiger'; el.innerHTML = `
      <div class="gc-body"><div class="gc-dial"><div class="gc-needle"></div></div><div class="gc-leds">${'<i></i>'.repeat(8)}</div></div>
      <div class="gc-found">${'<b></b>'.repeat(ROUNDS)}</div>`;
    document.body.appendChild(el);
    el.querySelectorAll('.gc-found b').forEach(b => b.style.backgroundImage = `url(${iconURL('star', { col: '#f2c318', size: 96 })})`);
  },
  start(ctx) {
    this.active = true; this.found = 0; this.acc = 0; this.idle = 0; this.lastWrong = -99; this.t = 0; this.level = 0;
    this.marker.visible = false; this.el.classList.add('on'); this.el.querySelectorAll('.gc-found b').forEach(b => b.classList.remove('got'));
    this.hide(ctx); ctx.Narrator.play('geiger_intro', { prio: 4 });
    ctx.ui.setAction({ icon: 'shovel', color: '#9fdc6a', onTap: () => this.dig(ctx) });
    ctx.ui.setExit(() => this.stop(ctx, true));
    ctx.voice && ctx.voice.listen({ dig: () => this.dig(ctx), here: () => this.dig(ctx) });
    return true;
  },
  hide(ctx) { // bury a crate somewhere in the field, not right under the explorer
    const h = ctx.hero.pos;
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * AREA.r, x = AREA.x + Math.cos(a) * d, z = AREA.z + Math.sin(a) * d;
      if (Math.hypot(x - h.x, z - h.z) > 5.5 || k === 39) { this.target = new THREE.Vector2(x, z); break; }
    }
    this.idle = 0;
  },
  dig(ctx) {
    if (!this.active || this.busy) return;
    const h = ctx.hero.pos, d = Math.hypot(h.x - this.target.x, h.z - this.target.y);
    ctx.hero.dig(); ctx.Sfx.thud();
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.35 + Math.random() * .1, 14), this.holeMat); hole.rotation.x = -Math.PI / 2;
    const fx = h.x + Math.sin(ctx.hero.heading) * .5, fz = h.z + Math.cos(ctx.hero.heading) * .5; hole.position.set(fx, heightAt(fx, fz) + .03, fz); ctx.scene.add(hole); this.holes.push(hole);
    if (d < DIG_R) return this.reveal(ctx);
    if (this.t - this.lastWrong > 7) { ctx.Narrator.play('geiger_wrong', { prio: 3 }); this.lastWrong = this.t; }
  },
  reveal(ctx) {
    this.busy = true; this.found++; const { x, y: z } = this.target, y = heightAt(x, z);
    this.crate.position.set(x, y - .7, z); this.crate.rotation.y = Math.random() * 6; this.crate.visible = true; this.rise = 0;
    ctx.Sfx.chime(); this.el.querySelectorAll('.gc-found b')[this.found - 1].classList.add('got');
    const win = this.found >= ROUNDS;
    ctx.Narrator.play(win ? 'geiger_win' : 'geiger_found', { prio: 5 });
    if (win) { ctx.Sfx.win(); ctx.ui.celebrate(); ctx.save.stars = (ctx.save.stars || 0) + 1; ctx.save.write(); if (ctx.ranks) ctx.ranks.mission('geiger'); }
    setTimeout(() => {
      this.crate.visible = false; this.busy = false;
      if (win) this.stop(ctx, false); else this.hide(ctx);
    }, win ? 9000 : 5200);
  },
  stop(ctx, early) {
    if (!this.active) return; this.active = false; this.busy = false; this.crate.visible = false; this.marker.visible = true;
    this.el.classList.remove('on'); ctx.ui.clearAction(); ctx.ui.setExit(null); ctx.voice && ctx.voice.listen(null);
    for (const h of this.holes) ctx.scene.remove(h); this.holes.length = 0;
    if (early) ctx.Narrator.play('geiger_bye', { prio: 3 });
    ctx.gameEnded(this);
  },
  update(dt, ctx) {
    this.marker.update(dt);
    if (this.crate.visible) { this.rise = Math.min(1, this.rise + dt * .9); const e = 1 - Math.pow(1 - this.rise, 3); this.crate.position.y = heightAt(this.crate.position.x, this.crate.position.z) - .7 + e * 1.05; this.crate.rotation.y += dt * .6; this.glow.material.opacity = .6 + .4 * Math.sin(this.t * 6); }
    if (!this.active) return;
    this.t += dt; this.idle += dt;
    const h = ctx.hero.pos, d = Math.hypot(h.x - this.target.x, h.z - this.target.y);
    if (Math.hypot(h.x - AREA.x, h.z - AREA.z) > 32) return this.stop(ctx, true);
    const lvl = this.busy ? 0 : Math.exp(-d / 2.8);           // 0 far .. 1 on top
    this.level += (lvl - this.level) * (1 - Math.exp(-dt * 6));
    const rate = this.busy ? 0 : .7 + 28 * lvl;                 // clicks per second
    this.acc -= dt; let k = 0; if (rate > 0) while (this.acc <= 0 && k++ < 4) { ctx.Sfx.click(); this.acc += -Math.log(1 - Math.random()) / rate; } if (this.acc < 0) this.acc = 0;
    this.el.querySelector('.gc-needle').style.transform = `rotate(${-60 + this.level * 120 + (Math.random() - .5) * 6 * this.level}deg)`;
    const n = Math.round(this.level * 8); this.el.querySelectorAll('.gc-leds i').forEach((l, i) => l.classList.toggle('lit', i < n));
    ctx.ui.pulseAction(d < DIG_R && !this.busy);
    if (this.idle > 45 && !ctx.Narrator.busy()) { ctx.Narrator.play('geiger_hint', { prio: 2 }); this.idle = 15; }
  },
};
