// Firefly Meadow (planned): catch fireflies when their hum is near. Placeholder: glowing fireflies drift here.
import * as THREE from 'three';
import { placeholder } from './placeholder.js';
import { heightAt } from '../world.js';
const pos = { x: -55, z: 68 };
export default placeholder({
  id: 'firefly', icon: 'firefly', color: '#f6e45a', pos, narr: 'game_firefly',
  decorate({ scene }) {
    const N = 70, geo = new THREE.BufferGeometry(), p = new Float32Array(N * 3), seeds = [];
    for (let i = 0; i < N; i++) seeds.push([Math.random() * 10, (Math.random() - .5) * 16, (Math.random() - .5) * 16, .4 + Math.random() * 1.4]);
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,170,1)'); gr.addColorStop(.25, 'rgba(240,230,90,.8)'); gr.addColorStop(1, 'rgba(240,230,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .35, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    pts.frustumCulled = false; scene.add(pts); let t = 0;
    return { update(dt) { t += dt; seeds.forEach(([ph, ox, oz, hy], i) => { const x = pos.x + ox + Math.sin(t * .4 + ph) * 1.5, z = pos.z + oz + Math.cos(t * .33 + ph * 1.3) * 1.5; p.set([x, heightAt(x, z) + hy + Math.sin(t * 1.3 + ph) * .3, z], i * 3); }); geo.attributes.position.needsUpdate = true; pts.material.opacity = .6 + .4 * Math.sin(t * 3); } };
  },
});
