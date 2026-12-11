// v0.17: D-Rex CATCH CUTSCENE. The D-Rex reaches out with ONE big front arm, grabs the explorer, lifts him toward its
// face; low-angle close-up camera, slight shake, slow-mo. It opens its jaw wide, the explorer is hidden inside the
// mouth, it chomps 2-3 times (chomp sounds), swallows (gulp + throat bulge), fades to black, a funny voiced line,
// and he wakes at the medic tent. Not gory: no blood, the explorer stays whole. ~6 s, tap to skip.
import * as THREE from 'three';

const T_END = 7.6;
// v0.17.1 palm point in the hand-bone local frame (found by placing marker spheres on the claw) and explorer waist height
const JAW_WIDE = 0.8;
const CURL_MAX = 0.8, CURL_SIGN = 1;
// v0.17.2 timeline (seconds of cutscene time)
const T_LIFT0 = 1.8, T_LIFT1 = 3.7;          // eased lift arc (~1.9 s)
const T_HIDE = 4.2;                          // explorer disappears into the mouth
const T_RELEASE = 5.0;                       // v0.17.2: hand keeps holding him at the mouth through the first chomp's open
const T_CHOMP0 = 4.45, T_CHOMP1 = 6.05;       // two slow chomps
const T_GONE = 5.0;                          // v0.17.2: hidden as the first chomp closes
const T_GULP = 6.1, T_FADE = 6.95;
const PALM_LOCAL = [0.1, 1.05, -0.62];
const WAIST_H = .75;
const sm = (a, b, t) => { const k = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const B0 = (d, k) => d.B[k] ? d.B[k].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();

// rotate bone so that the direction bone->child turns toward the direction bone->target (world space)
function aim(bone, child, target, w = 1) {
  bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
  const bp = bone.getWorldPosition(_a), cd = child.getWorldPosition(_b).sub(bp).normalize(), td = _c.copy(target).sub(bp).normalize();
  if (cd.lengthSq() < .5 || td.lengthSq() < .5) return;
  _q.setFromUnitVectors(cd, td);
  if (w < 1) _q.slerp(new THREE.Quaternion(), 1 - w);
  const bw = bone.getWorldQuaternion(_q2);
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  bone.quaternion.copy(parent.multiply(_q.multiply(bw)));
  bone.updateWorldMatrix(false, true);
}
// two-bone IK: upper (upArm) -> lower (foreArm) -> end (hand)
function ik2(upper, lower, end, target, pole, w = 1) {
  for (let it = 0; it < 3; it++) {
    aim(lower, end, target, w);
    aim(upper, end, target, w);
  }
  // pole: swing the elbow toward the pole around the shoulder->target axis
  if (pole) {
    upper.updateWorldMatrix(true, false);
    const s = upper.getWorldPosition(new THREE.Vector3()), e = lower.getWorldPosition(new THREE.Vector3()), t = _v.copy(target);
    const axis = t.clone().sub(s).normalize();
    const proj = v => v.clone().sub(axis.clone().multiplyScalar(v.dot(axis)));
    const pe = proj(e.clone().sub(s)), pp = proj(pole.clone().sub(s));
    if (pe.lengthSq() > 1e-4 && pp.lengthSq() > 1e-4) {
      pe.normalize(); pp.normalize();
      let ang = Math.acos(THREE.MathUtils.clamp(pe.dot(pp), -1, 1));
      if (new THREE.Vector3().crossVectors(pe, pp).dot(axis) < 0) ang = -ang;
      const q = new THREE.Quaternion().setFromAxisAngle(axis, ang * w);
      const parent = upper.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      const uw = upper.getWorldQuaternion(new THREE.Quaternion());
      upper.quaternion.copy(parent.multiply(q.multiply(uw)));
      upper.updateWorldMatrix(false, true);
    }
  }
}

export const cutscene = {
  startCutscene() {
    const ctx = this.ctx, d = this.drex();
    this.endChase('caught');            // stop the chase, clear guides/highlights
    this.state = 'cutscene'; this.cutT = 0; this.endKind = 'caught';
    ctx.Sfx.drexAlarm(false); ctx.Sfx.drexGrab();
    ctx.autoWalk = null; document.body.classList.add('drexcut');
    const hero = ctx.hero, hp = hero.pos.clone();
    // turn the D-Rex to face the hero (so the grab comes toward him), and put it a fixed distance away
    const dp = d.root.getWorldPosition(new THREE.Vector3());
    d.root.rotation.y = Math.atan2(hp.x - dp.x, hp.z - dp.z);
    // stage: the explorer stands ~3.3 m in front of the D-Rex's chest (not under its belly), along the same direction
    {
      const f0 = new THREE.Vector3(Math.sin(d.root.rotation.y), 0, Math.cos(d.root.rotation.y));
      const chestW = dp.clone().addScaledVector(f0, 2.8);
      const staged = chestW.clone().addScaledVector(f0, 2.4);
      staged.y = hp.y;
      if (this.inside) { staged.x = THREE.MathUtils.clamp(staged.x, 6000 - 9.5, 6000 + 9.5); staged.z = THREE.MathUtils.clamp(staged.z, -12.5, 12.5); }
      hp.copy(staged); hero.pos.copy(staged); hero.fig.root.position.copy(staged);
      // face the explorer toward the D-Rex
      if ('heading' in hero) hero.heading = d.root.rotation.y + Math.PI;
    }
    // remember hero figure transform so we can restore it
    const fr = hero.fig.root;
    d.root.updateMatrixWorld(true);
    const hR = B0(d, 'handR'), toH = hp.clone().sub(d.root.getWorldPosition(new THREE.Vector3())); toH.y = 0; toH.normalize();
    const sd = new THREE.Vector3(toH.z, 0, -toH.x); const camSide = -(hR.clone().sub(d.root.getWorldPosition(new THREE.Vector3())).dot(sd) >= 0 ? 1 : -1);   // v0.17.1: palm side of the grabbing hand
    this.cut = { camSide, heroParent: fr.parent, heroPos0: hp, d, side: 'R', grabbed: false, hidden: false, chomps: 0, gulped: false, faded: false, done: false, heroScale: fr.scale.clone() };
    // v0.17.2: the rig has no fingers long enough to wrap him, so three curved claw-fingers (skin coloured) are added for the
    // cutscene only; they swing in from the palm side and close around his waist, and ride with him through the lift.
    {
      const grp = new THREE.Group(); grp.name = 'cutGripFingers';
      const mat = new THREE.MeshStandardMaterial({ color: 0xd9b48c, roughness: .75 });
      const R = .33, tube = .095, arc = 2.9, fingers = [];
      for (let i = 0; i < 3; i++) {
        const piv = new THREE.Group(); grp.add(piv);
        piv.add(new THREE.Mesh(new THREE.TorusGeometry(R, tube * (1 - i * .06), 8, 28, arc), mat));
        const tip = new THREE.Mesh(new THREE.ConeGeometry(tube * 1.05, .2, 8), mat);
        tip.position.set(Math.cos(arc) * R, Math.sin(arc) * R, 0); tip.rotation.z = arc; piv.add(tip);
        fingers.push(piv);
      }
      grp.visible = false; ctx.scene.add(grp);
      this.cut.grip = { grp, fingers, arc };
    }
    this.cutSkip = () => { if (this.state === 'cutscene') this.cutT = Math.max(this.cutT, T_FADE); };
    if (!this._cutTap) { this._cutTap = true; window.addEventListener('pointerdown', () => { if (this.state === 'cutscene' && this.cutT > .4) this.cutSkip(); }, true); }
  },

  updateCutscene(dt) {
    const ctx = this.ctx, C = this.cut; if (!C) return;
    // slow-mo: the animation runs at 0.85x of real time
    this.cutT += dt; const t = this.cutT;   // v0.17.2: real time (was .85x slow-mo), phases eased below
    const d = C.d, B = d.B, hero = ctx.hero, fr = hero.fig.root;
    d.update(dt, 0);
    d.root.updateMatrixWorld(true);
    const side = C.side;
    const up = B['upArm' + side], fore = B['foreArm' + side], hand = B['hand' + side];
    const rootP = d.root.getWorldPosition(new THREE.Vector3());
    const fwd = new THREE.Vector3(Math.sin(d.root.rotation.y), 0, Math.cos(d.root.rotation.y));
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const heroP = C.heroPos0;
    const headB = B.head, jawB = B.jaw;

    // ---- phase weights ----
    const reach = sm(0, 1.2, t);                 // arm reaches down/out to the hero
    const lift = sm(T_LIFT0, T_LIFT1, t);        // v0.17.2: lifts him up to the face over ~1.9 s, eased
    const mouthOpen = sm(3.5, 4.1, t) * (1 - sm(4.25, 4.45, t));

    // target for the hand: on the hero (ground) -> in front of the mouth
    const headP = headB.getWorldPosition(new THREE.Vector3());
    const mouth = headP.clone().addScaledVector(fwd, 1.4).add(new THREE.Vector3(0, -.55, 0));
    const grabAt = heroP.clone().add(new THREE.Vector3(0, .9, 0));
    const handT = grabAt.clone().lerp(mouth, lift);
    const pole = rootP.clone().addScaledVector(right, side === 'R' ? 6 : -6).addScaledVector(fwd, 2).add(new THREE.Vector3(0, 3, 0));
        // arc: the hand rises a little higher in the middle of the lift, so the path is a smooth arc, not a straight line
    handT.y += Math.sin(Math.PI * lift) * .7;
    if (up && fore && hand && t < T_RELEASE) ik2(up, fore, hand, handT, pole, reach);

    // neck/head dip toward the hero while reaching, then raise to meet him
    const dip = reach * (1 - lift);
    d.rot('neck', new THREE.Vector3(1, 0, 0), dip * .25 - lift * .05);
    d.rot('head', new THREE.Vector3(1, 0, 0), dip * .2);

    // jaw: opens wide, then chomps: wide open -> SNAP shut -> hold, 3 times, with a head shake on each snap
    let jaw = mouthOpen * 2.1;
    // v0.17.2: two slow, weighty chomps: open wide (eased), close firmly, hold shut
    const chompWin = t > T_CHOMP0 && t < T_CHOMP1;
    let snap = 0, chompIdx = 0;
    if (chompWin) {
      const per = (T_CHOMP1 - T_CHOMP0) / 2;
      chompIdx = Math.min(1, Math.floor((t - T_CHOMP0) / per));
      const c = ((t - T_CHOMP0) / per) % 1;
      let open;
      if (c < .45) open = sm(0, .45, c);             // open wide
      else if (c < .58) open = 1;                   // hold open
      else if (c < .72) { const k = (c - .58) / .14; open = 1 - k * k; }   // firm close (accelerating)
      else open = 0;                                // hold shut
      jaw = 2.1 * open;
      snap = (c >= .68 && c < .9) ? Math.sin((c - .68) / .22 * Math.PI) : 0;
    }
    if (snap > 0) {
      const n = chompIdx;
      d.rot('head', new THREE.Vector3(0, 1, 0), snap * .22 * Math.sin(n * 2.1 + t * 30));
      d.rot('head', new THREE.Vector3(0, 0, 1), snap * .12 * Math.sin(t * 37));
      d.rot('neck', new THREE.Vector3(0, 1, 0), snap * .1 * Math.sin(t * 30));
    }
    // v0.17.1: + opens the jaw. The wide-open look (tested) needs ~2.6 rad in total, i.e. ~1.3 rad applied twice:
    // applying it in two half steps keeps the quaternion on the intended side.
    // v0.17.2: the ~2.6 rad (147 deg) applied before swung the lower jaw past open; Blender check shows ~45 deg (0.8 rad)
    // gives a clear wide gape. jaw peaks at 2.1 during chomps -> scale so the peak is ~0.8 rad.
    const jawA = jaw * (JAW_WIDE / 2.1);
    if (jawA) d.rot('jaw', new THREE.Vector3(1, 0, 0), jawA);

    // v0.17.2: claw bones (added to the glb) curl the three claws as the hand closes on him, and relax as he goes into the mouth
    {
      const curl = sm(1.15, 1.75, t) * (1 - sm(3.3, 3.6, t));
      for (const k of ['clawAR', 'clawBR', 'clawCR']) if (B[k]) d.rot(k, new THREE.Vector3(1, 0, 0), CURL_SIGN * CURL_MAX * curl);
    }
    // ---- hero: follow the hand once grabbed, then disappear into the mouth ----
    if (t >= 1.2 && !C.grabbed) { C.grabbed = true; }
    if (C.grabbed && !C.hidden && hand) {
      // v0.17.1: put the explorer IN the hand: his waist sits at a palm point in hand-bone local space, his body along
      // world up but tilted with the hand, so the claws wrap around his waist. Blend in from where he stood.
      hand.updateWorldMatrix(true, false);
      const palm = new THREE.Vector3(...PALM_LOCAL).applyMatrix4(hand.matrixWorld);
      const k = sm(1.15, 1.6, t);
      const waist = palm;
      // body axis: mostly world up, leaning with the hand's claw axis
      const clawAxis = new THREE.Vector3(0, 1, 0).transformDirection(hand.matrixWorld);
      const up = new THREE.Vector3(0, 1, 0).lerp(clawAxis.clone().multiplyScalar(Math.sign(clawAxis.y || 1)), .25).normalize();
      const wantFeet = waist.clone().addScaledVector(up, -WAIST_H);
      const feet = heroP.clone().lerp(wantFeet, k);
      fr.position.copy(feet); hero.pos.copy(feet);
      // orientation: align figure up with `up`, face toward the camera side
      const qUp = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
      const faceYaw = new THREE.Quaternion().setFromAxisAngle(up, C.faceYaw || 0);
      const target = faceYaw.multiply(qUp);
      fr.quaternion.slerp(target, k);
    }
    if (t >= T_GONE && !C.hidden) { C.hidden = true; fr.visible = false; }   // v0.17.2: stays held at the open mouth until the first chomp closes
    // chomp sounds at each jaw close
    if (chompWin) {
      const per = (T_CHOMP1 - T_CHOMP0) / 2;
      const c = Math.floor((t - T_CHOMP0) / per - .68) + 1;   // count at each close
      if (c > C.chomps && c <= 2 && t >= T_CHOMP0 + .68 * per) { C.chomps = c; ctx.Sfx.drexChomp(); }
    }
    // swallow: gulp + throat bulge (scale the neck bone a little)
    if (t >= T_GULP && !C.gulped) { C.gulped = true; ctx.Sfx.drexGulp(); }
    // swallow: head tips up then settles while the throat bulge travels down
    { const g = sm(T_GULP, T_GULP + .8, t); if (g > 0) { d.rot('head', new THREE.Vector3(1, 0, 0), -Math.sin(g * Math.PI) * .18); d.rot('neck', new THREE.Vector3(1, 0, 0), -Math.sin(g * Math.PI) * .1); } }
    if (B.neck) { const b = Math.sin(sm(T_GULP, T_GULP + .8, t) * Math.PI); B.neck.scale.set(1 + .22 * b, 1 + .1 * b, 1 + .22 * b); }
    // fade to black
    if (t >= T_FADE && !C.faded) { C.faded = true; ctx.ui.fade(true); }
    if (t >= T_END && !C.done) { C.done = true; this.finishCutscene(); return; }

    // ---- camera: three-quarter view of the D-Rex's face/chest, low angle looking up, follows the lift ----
    const cam = ctx.camera;
    const headNow = headB.getWorldPosition(new THREE.Vector3());
    const handNow = hand ? hand.getWorldPosition(new THREE.Vector3()) : headNow.clone();
    const heroNow = fr.visible ? fr.position.clone().add(new THREE.Vector3(0, .9, 0)) : mouth.clone();
    const chest = headNow.clone().addScaledVector(fwd, -2.2).add(new THREE.Vector3(0, -1.2, 0));
    // focus moves from the explorer on the ground to the face as he is lifted
    const early = (fr.visible ? fr.position.clone().add(new THREE.Vector3(0, .6, 0)) : heroNow).lerp(handNow, .5);
    const late = headNow.clone().addScaledVector(fwd, .6).add(new THREE.Vector3(0, -.5, 0));
    const focus = early.lerp(late, Math.max(lift, sm(3.0, 3.8, t)));
    const chompCam = sm(3.6, 4.1, t);
    if (chompCam > 0) focus.lerp(headNow.clone().addScaledVector(fwd, 1.3).add(new THREE.Vector3(0, -.7, 0)), chompCam);
    const sideSign = C.camSide || 1;
    let dist = THREE.MathUtils.lerp(8.0, 5.6, Math.max(lift, sm(3.0, 3.8, t)));
    dist *= 1 - .1 * sm(0, T_LIFT0, t);            // v0.17.2: slow push-in during the grab
    dist = THREE.MathUtils.lerp(dist, 5.4, chompCam);   // v0.17.2: far enough that the whole head and jaw stay in frame
    // early (grab): camera more in front and lower-mid, so the other front leg doesn't hide the grabbing hand
    const frontK = 1 - sm(1.6, 2.8, t);
    // v0.17.2: during the grab the camera is on the OTHER side, where the near front leg doesn't hide the explorer and the
    // grabbing hand; it swings back to the palm side through the lift
    const grabSide = THREE.MathUtils.lerp(-sideSign, sideSign, sm(1.9, 2.7, t));
    const cp = focus.clone().addScaledVector(fwd, dist * (.42 + .5 * frontK)).addScaledVector(right, grabSide * dist * (.9 - .35 * frontK));
    // chomp close-up: in front of the snout, a bit to the palm side, slightly low -> dramatic low angle on the jaws
    if (chompCam > 0) {
      const cc = focus.clone().addScaledVector(fwd, dist * 1.0).addScaledVector(right, sideSign * dist * .38);
      cc.y = focus.y - .3;
      cp.lerp(cc, chompCam);
    }
    cp.y = Math.max(.8, focus.y - .4);
    if (this.inside) { // stay inside the clean room
      cp.x = THREE.MathUtils.clamp(cp.x, 6000 - 10.4, 6000 + 10.4); cp.z = THREE.MathUtils.clamp(cp.z, -13.2, 13.2); cp.y = Math.min(cp.y, 7.6);
    }
    // v0.17.2: chomp/swallow: side 3/4 view at head height framing the whole head, the open jaws and the explorer held at the mouth
    const sideK = sm(3.55, 4.3, t);
    if (sideK > 0) {
      const jawNow = jawB.getWorldPosition(new THREE.Vector3());
      const tgt = headNow.clone().lerp(jawNow, .6);
      const sc = tgt.clone().addScaledVector(right, -4.5).addScaledVector(fwd, 4.0);
      if (this.inside) { sc.x = THREE.MathUtils.clamp(sc.x, 6000 - 10.4, 6000 + 10.4); sc.z = THREE.MathUtils.clamp(sc.z, -13.2, 13.2); }
      cp.lerp(sc, sideK); focus.lerp(tgt, sideK);
    }
    // v0.17.2: smooth handheld drift (sums of slow sines, no per-frame random jitter), stronger on the chomps
    const amp = .02 + .06 * (chompWin ? 1 : 0) + .03 * sm(T_GULP, T_GULP + .3, t) * (1 - sm(T_FADE, T_END, t));
    cp.x += amp * (Math.sin(t * 2.3) * .6 + Math.sin(t * 5.1 + 1.7) * .4);
    cp.y += amp * (Math.sin(t * 1.9 + .8) * .6 + Math.sin(t * 4.3 + 2.9) * .4);
    cam.position.copy(cp); cam.lookAt(focus);
    cam.rotation.z += Math.sin(t * 1.3) * .012 + (chompWin ? .008 * Math.sin(t * 3.7) : 0);
    // grip fingers: after the camera is placed so they close on the side facing the camera
    if (C.grip) {
      const Gp = C.grip, fingers = Gp.fingers;
      const show = t > .95 && fr.visible && !C.hidden;
      Gp.grp.visible = show;
      if (show) {
        fr.updateWorldMatrix(true, false);
        const close = sm(1.05, 1.8, t);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(fr.getWorldQuaternion(new THREE.Quaternion())).normalize();
        const feet = fr.getWorldPosition(new THREE.Vector3());
        const toCam = cam.position.clone().sub(feet); toCam.addScaledVector(up, -toCam.dot(up));
        if (toCam.lengthSq() < 1e-6) toCam.set(0, 0, 1); toCam.normalize();
        const yA = new THREE.Vector3().crossVectors(up, toCam).normalize();
        const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(toCam, yA, up));
        fingers.forEach((piv, i) => {
          piv.position.copy(feet).addScaledVector(up, .6 + i * .2);
          // open: swung back toward the palm and wider; closed: arc centred on the camera-facing side of his waist
          const open = 1.5 * (1 - close);
          piv.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Gp.arc / 2 + open + (i - 1) * .1));
          piv.scale.setScalar(THREE.MathUtils.lerp(1.4, 1, close));
        });
      }
    }
  },

  finishCutscene() {
    const ctx = this.ctx, C = this.cut;
    const fr = ctx.hero.fig.root;
    fr.visible = true; if (C && C.heroScale) fr.scale.copy(C.heroScale); fr.quaternion.identity();
    const d = C && C.d; if (d && d.B.neck) d.B.neck.scale.set(1, 1, 1);
    if (C && C.grip) { C.grip.grp.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); C.grip.fingers[0].children[0].material.dispose(); C.grip.grp.removeFromParent(); }
    if (this.inside) this.leaveRealm(true);
    const m = ctx.area.medic; ctx.place(m.x, m.z + 2.2, Math.PI);
    ctx.Narrator.play('drex_gulp', { prio: 10 });
    this.resetLab();
    this.cut = null; document.body.classList.remove('drexcut');
    setTimeout(() => ctx.ui.fade(false), 500);
  },
};
