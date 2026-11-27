// Radio Tower Echo (planned): tune higher/lower, guess the animal sound. Placeholder: the old lattice tower + radio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { placeholder } from './placeholder.js';
import { prop } from '../build.js';
import { heightAt, world } from '../world.js';
import { M } from '../materials.js';
const pos = { x: 36, z: -30 };
export default placeholder({
  id: 'radio', icon: 'radio', color: '#b48cf0', pos, narr: 'game_radio',
  decorate({ scene }) {
    const x = pos.x + 3.5, z = pos.z - 3, y = heightAt(x, z), H = 16, parts = [];
    const bar = (a, b, r = .05) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, d.length(), 5); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate(a.x, a.y, a.z); parts.push(g); };
    const leg = (i, h) => { const s = 1.6 * (1 - h / H * .75), a = i * Math.PI / 2 + Math.PI / 4; return new THREE.Vector3(Math.cos(a) * s, h, Math.sin(a) * s); };
    for (let i = 0; i < 4; i++) { bar(leg(i, 0), leg(i, H), .07); for (let h = 0; h < H; h += 2) { bar(leg(i, h), leg((i + 1) % 4, h + 2), .03); bar(leg((i + 1) % 4, h), leg(i, h + 2), .03); } }
    const tower = new THREE.Mesh(mergeGeometries(parts), M.rust(0xc0a090)); tower.position.set(x, y - .1, z); tower.rotation.z = .06; tower.castShadow = true; scene.add(tower);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), M.emissive(0xff2a1a, 2)); lamp.position.set(x + 1, y + H + .1, z); scene.add(lamp);
    world.addCircle(x, z, 1.8);
    prop(scene, 'wooden_crate_02', pos.x + 1.5, pos.z - .5, { collide: .5 }); prop(scene, 'vintage_radio_transceiver', pos.x + 1.5, pos.z - .5, { y: .6, ry: 2.5 });
    let t = 0; return { update(dt) { t += dt; lamp.visible = Math.sin(t * 3) > 0; } };
  },
});
