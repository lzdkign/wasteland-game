// Areas of the world. Each area file exports build(scene, ctx) and returns its places/spawn.
// To add a new area: create js/areas/<name>.js and add it here.
import * as wasteland from './wasteland.js';
export const AREAS = [wasteland];
