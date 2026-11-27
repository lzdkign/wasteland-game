// A mini-game beacon: picture sign + soft glowing ring on the ground, visible from far away.
import * as THREE from 'three';
import { pictoSign } from '../build.js';
import { heightAt } from '../world.js';
export function beacon(scene, x, z, icon, color) {
  const g = new THREE.Group(); scene.add(g);
  const sign = pictoSign(scene, x, z, icon, { bg: color, h: 2.4, size: 1.25 });
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const gr = c.createRadialGradient(64, 64, 30, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.75, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, heightAt(x, z) + .06, z); scene.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true }));
  beam.position.set(x, heightAt(x, z) + 15, z); scene.add(beam);
  let t = Math.random() * 5;
  return {
    sign, ring, beam, x, z,
    set visible(v) { sign.visible = ring.visible = beam.visible = v; },
    update(dt) { t += dt; ring.material.opacity = .35 + .25 * Math.sin(t * 2.5); ring.scale.setScalar(1 + .06 * Math.sin(t * 2.5)); },
  };
}
