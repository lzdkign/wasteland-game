// Bunker Buttons (planned): Simon-style colour + shape memory panel, spoken. Placeholder scenery for now.
import * as THREE from 'three';
import { placeholder } from './placeholder.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
const pos = { x: -48, z: -28 };
export default placeholder({
  id: 'bunker', icon: 'bunker', color: '#5aa0e8', pos, narr: 'game_bunker',
  decorate({ scene }) {
    const x = pos.x - 3, z = pos.z - 3, y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y - .6, z); g.rotation.y = .5; scene.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(5, 2.8, 4), M.concrete(0x9d998f)); body.position.y = 1.2; body.castShadow = body.receiveShadow = true; g.add(body);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, .15), M.rust(0x9a8a70)); door.position.set(0, 1.3, 2.05); g.add(door);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .1), M.paint(0x2a2a2a, .5)); panel.position.set(1.7, 1.5, 2.05); g.add(panel);
    const cols = [0xd83a2e, 0x2f7fd8, 0x33b04a, 0xf2c318], btns = [];
    cols.forEach((c, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .06, 16), M.emissive(c, .6)); b.rotation.x = Math.PI / 2; b.position.set(1.7 + (i % 2 ? .2 : -.2), 1.5 + (i < 2 ? .2 : -.2), 2.12); g.add(b); btns.push(b); });
    world.addBox(x, z, 2.6, 2.1, .5);
    let t = 0; return { update(dt) { t += dt; const k = Math.floor(t * 1.5) % 4; btns.forEach((b, i) => b.material = M.emissive(cols[i], i === k ? 2.5 : .4)); } };
  },
});
