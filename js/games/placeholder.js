// Factory for mini-games that are planned but not built yet: a beacon + scenery + a spoken "coming soon".
import { beacon } from './marker.js';
export function placeholder({ id, icon, color, pos, narr, decorate, mapAt }) {
  return {
    id, icon, color, pos, mapAt, narr, soon: true, radius: 3.2,
    build(ctx) { this.marker = beacon(ctx.scene, pos.x, pos.z, icon, color); this.deco = decorate ? decorate(ctx) : null; },
    start(ctx) { ctx.Narrator.play(narr, { prio: 3 }); ctx.ui.flash('lock', color); return false; }, // false = nothing to run yet
    update(dt, ctx) { this.marker.update(dt); if (this.deco && this.deco.update) this.deco.update(dt, ctx); },
  };
}
