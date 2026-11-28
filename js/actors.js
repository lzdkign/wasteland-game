// People in the world: the hero's controller, the Level A hazmat crew at the gates, and slow kid-safe infected.
import * as THREE from 'three';
import { Figure, SUIT } from './figure.js';
import { heightAt, world, zoneAt, RINGS, GATE_HALF } from './world.js';

const tmp = new THREE.Vector3();
// ---------- hero ----------
export class Hero {
  constructor(scene) {
    this.fig = new Figure('eli'); scene.add(this.fig.root);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector2(); this.heading = 0; this.speed = 0;
    this.radius = .28; this.digT = 0; this.stepPh = 0; this.suit = 'D'; this.fig.dress('D');
  }
  get level() { return SUIT[this.suit].level; }
  wear(id) { this.suit = id; this.fig.dress(id); }
  place(x, z, heading = this.heading) { this.pos.set(x, heightAt(x, z), z); this.heading = heading; this.vel.set(0, 0); }
  dig() { this.digT = .7; }
  // mx,mz: desired velocity in world space (m/s)
  update(dt, mx, mz, Sfx) {
    const a = 1 - Math.exp(-dt * 7); this.vel.x += (mx - this.vel.x) * a; this.vel.y += (mz - this.vel.y) * a;
    const sp = this.vel.length(); this.speed = sp;
    if (sp > .05) {
      const prevD = { x: this.pos.x, z: this.pos.z };
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt; world.collide(this.pos, this.radius, prevD);
      const want = Math.atan2(this.vel.x, this.vel.y); let dh = want - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      this.heading += dh * (1 - Math.exp(-dt * 10));
      const ph = this.fig.rig.phase; if (Math.floor(ph / Math.PI) !== Math.floor(this.stepPh / Math.PI)) Sfx.step(Math.min(1.2, sp / 1.5)); this.stepPh = ph;
    }
    this.pos.y = heightAt(this.pos.x, this.pos.z);
    const f = this.fig; f.root.position.copy(this.pos); f.root.rotation.y = this.heading;
    f.update(dt, this.digT > 0 ? 0 : sp, {});
    if (this.digT > 0) { // quick crouch-and-dig motion
      this.digT -= dt; const k = Math.sin(Math.min(1, (.7 - this.digT) / .7) * Math.PI), B = f.rig.bones;
      B.chest.rotation.x += .55 * k; B.shL.rotation.x -= 1.1 * k; B.shR.rotation.x -= 1.1 * k; B.knL.rotation.x += .6 * k; B.knR.rotation.x += .6 * k; B.hipL.rotation.x -= .5 * k; B.hipR.rotation.x -= .5 * k; B.pelvis.position.y -= .1 * k;
    }
  }
}

// ---------- hazmat crew ----------
export const TALK = {
  C: ['talk_C1', 'talk_C2', 'talk_C3', 'talk_C4'],
  B: ['talk_B1', 'talk_B2', 'talk_B3', 'talk_B4'],
  A: ['talk_A1', 'talk_A2', 'talk_A3', 'talk_A4'],
  med: ['talk_med1', 'talk_med2', 'talk_med3', 'talk_med4', 'talk_med5'],
  vet: ['talk_vet1', 'talk_vet2', 'talk_vet3', 'talk_vet4'],
  in: ['talk_in1', 'talk_in2', 'talk_in3', 'talk_in4', 'talk_in5'],
};

export class Crew {
  constructor(scene, { x, z, face = 0, color = 0x9cc62a, ring = null, medic = false, vet = false, indoor = false }) {
    this.fig = new Figure('daniel'); this.fig.dress('A', color); scene.add(this.fig.root);
    this.home = new THREE.Vector3(x, heightAt(x, z), z); this.pos = this.home.clone(); this.face = face; this.heading = face; this.ring = ring; this.medic = medic; this.vet = vet; this.indoor = indoor;
    this.target = this.home.clone(); this.warnT = 0; this.raise = 0; this.talkT = 0; this.lastTalk = null;
    world.addCircle(x, z, .45); this.col = world.colliders[world.colliders.length - 1];
  }
  talkKind() { return this.medic ? 'med' : this.vet ? 'vet' : this.indoor ? 'in' : (this.ring && this.ring.id) || 'C'; }
  talk(ctx) {
    const ids = TALK[this.talkKind()] || TALK.C;
    const pool = ids.filter(i => i !== this.lastTalk);
    const id = (pool.length ? pool : ids)[Math.floor(Math.random() * (pool.length || ids.length))];
    this.lastTalk = id; this.warnT = Math.max(this.warnT, 3); this.talkT = 5.5;
    ctx.Narrator.play(id, { prio: 5 });
    return id;
  }
  // step toward the explorer and hold up a hand
  warn(heroPos) { const gx = this.ring ? this.ring.gate[0] : this.home.x; this.target.set(gx + THREE.MathUtils.clamp((heroPos.x - gx) * .6, -GATE_HALF + .8, GATE_HALF - .8), 0, this.home.z + (this.ring ? .9 : 0)); this.warnT = 6; }
  update(dt, heroPos) {
    const f = this.fig; let speed = 0;
    if (this.warnT > 0) this.warnT -= dt; else this.target.copy(this.home);
    if (this.talkT > 0) this.talkT -= dt;
    tmp.set(this.target.x - this.pos.x, 0, this.target.z - this.pos.z); const d = tmp.length();
    if (d > .15) { const v = Math.min(1.3, d * 2); this.pos.x += tmp.x / d * v * dt; this.pos.z += tmp.z / d * v * dt; speed = v; }
    this.pos.y = heightAt(this.pos.x, this.pos.z); this.col.x = this.pos.x; this.col.z = this.pos.z;
    const near = Math.hypot(heroPos.x - this.pos.x, heroPos.z - this.pos.z) < 14;
    const want = speed > .2 ? Math.atan2(tmp.x, tmp.z) : near ? Math.atan2(heroPos.x - this.pos.x, heroPos.z - this.pos.z) : this.face;
    let dh = want - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.heading += dh * (1 - Math.exp(-dt * 4));
    f.root.position.copy(this.pos); f.root.rotation.y = this.heading;
    f.update(dt, speed, { stride: .6 });
    this.raise += ((this.warnT > 0 ? 1 : 0) - this.raise) * (1 - Math.exp(-dt * 5));
    if (this.raise > .01) { const B = f.rig.bones; B.shR.rotation.x -= 1.9 * this.raise; B.shR.rotation.z += .25 * this.raise; B.elR.rotation.x -= .5 * this.raise; }
  }
}

// ---------- infected (kid-safe: slow, quiet, keep their distance, no gore) ----------
export class Infected {
  constructor(scene, { x, z, roam = 7 }) {
    this.fig = new Figure('daniel'); this.fig.dress('infected'); scene.add(this.fig.root);
    this.home = new THREE.Vector2(x, z); this.pos = new THREE.Vector3(x, heightAt(x, z), z); this.roam = roam; this.heading = Math.random() * 6;
    this.goal = this.home.clone(); this.wait = Math.random() * 3; this.speedK = .8 + Math.random() * .3;
    this.pursue = false; this.burstT = 0;
  }
  update(dt, heroPos) {
    const hx = heroPos.x - this.pos.x, hz = heroPos.z - this.pos.z, hd = Math.hypot(hx, hz);
    let gx = this.goal.x - this.pos.x, gz = this.goal.y - this.pos.z, gd = Math.hypot(gx, gz), speed = 0;
    if (this.pursue) {
      gx = hx; gz = hz; gd = hd;
      if (gd > 1.05) {
        const run = 3.2; speed = this.burstT > 0 ? run * 0.98 : run * 0.88;
        this.burstT = Math.max(0, this.burstT - dt);
        const prevD = { x: this.pos.x, z: this.pos.z };
        this.pos.x += gx / gd * speed * dt; this.pos.z += gz / gd * speed * dt; world.collide(this.pos, .3, prevD);
        const want = Math.atan2(gx, gz); let dh = want - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.heading += dh * (1 - Math.exp(-dt * 6));
      }
    } else {
      if (hd < 9 && hd > 2.2 && Math.hypot(heroPos.x - this.home.x, heroPos.z - this.home.y) < this.roam + 6) { gx = hx; gz = hz; gd = hd; }
      else if (gd < .4) { this.wait -= dt; if (this.wait < 0) { const a = Math.random() * 6.28, r = Math.random() * this.roam; this.goal.set(this.home.x + Math.cos(a) * r, this.home.y + Math.sin(a) * r); this.wait = 2 + Math.random() * 4; } }
      if (gd > .4 && !(hd <= 2.2)) {
        speed = .38 * this.speedK; const prevD = { x: this.pos.x, z: this.pos.z };
        this.pos.x += gx / gd * speed * dt; this.pos.z += gz / gd * speed * dt; world.collide(this.pos, .3, prevD);
        const want = Math.atan2(gx, gz); let dh = want - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.heading += dh * (1 - Math.exp(-dt * 1.5));
      }
    }
    this.pos.y = heightAt(this.pos.x, this.pos.z);
    this.fig.root.position.copy(this.pos); this.fig.root.rotation.y = this.heading;
    this.fig.update(dt, speed, { stride: this.pursue ? .42 : .38, armsForward: .45, shamble: 1 });
    return hd;
  }
}
