// Modes run alongside free exploring (unlike mini-games, which take over the action button while they run).
// Each lives in its own file with build(ctx) / ready(ctx) / enter(ctx) / update(dt, ctx); add new ones to this list.
import hunt from './hunt.js';
import score from './score.js';
import indoors from './indoors.js';
import deep from './deep.js';
import danger from './danger.js';
import puppy from './puppy.js';
import ranks from './ranks.js';
import daynight from './daynight.js';
import geigertool from './geigertool.js';
import words from './words.js';
export const MODES = [score, hunt, indoors, deep, danger, puppy, ranks, daynight, geigertool, words];
