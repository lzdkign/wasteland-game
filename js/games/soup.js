// Cure Soup (planned): pick vegetables with a Level A medic to make soup for an infected patient. Placeholder at the medic tent.
import * as THREE from 'three';
import { placeholder } from './placeholder.js';
import { prop } from '../build.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
const pos = { x: -15.5, z: 87.5 };
export default placeholder({
  id: 'soup', icon: 'soup', color: '#ff8a5c', pos, mapAt: { mx: -38, mz: 92 }, narr: 'game_soup',
  decorate({ scene, makeCrew }) {
    const x = -14, z = 89, y = heightAt(x, z);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .8), M.paint(0x6b5a44, .8)); table.position.set(x, y + .75, z); table.castShadow = true; scene.add(table);
    for (const [dx, dz] of [[-.6, -.33], [.6, -.33], [-.6, .33], [.6, .33]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .75, .05), M.metal(0x777777)); l.position.set(x + dx, y + .37, z + dz); scene.add(l); }
    prop(scene, 'pot_enamel_01', x - .2, z, { y: .79 }); for (let i = 0; i < 3; i++) prop(scene, 'sweet_potato', x + .35 + i * .12, z + .1 - i * .08, { y: .8, ry: i });
    world.addBox(x, z, .75, .45, 0);
    if (makeCrew) makeCrew({ x: -15.8, z: 89.6, face: Math.PI * .6, color: 0xe9e9e4, medic: true });
  },
});
