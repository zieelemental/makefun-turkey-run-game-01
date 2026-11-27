// The screenshot scenes behind ?shot=title|play|kitchen|escaped|caught. Each one plays the
// real rules forward from a fresh world for a fixed distance or time, steered by a simple
// autopilot (jump the hazard ahead, slide under branches, run through haystacks to hide,
// hop for high corn), so the frame is what a real game looks like and the same seed always
// gives the same frame.
import { FIELD, GOAL_DISTANCE, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER } from './world.js';
import { KIND_BRANCH, KIND_CORN, KIND_HAYSTACK, KIND_KNIFE } from './obstacles.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
/** How far ahead, in pixels, the autopilot watches for hazards. */
const LOOKAHEAD = 420;
/** How close a ground hazard must be before the pilot jumps. */
const JUMP_AT = 240;
/** How close a branch must be before the pilot slides. */
const SLIDE_AT = 190;

function nearestOf(world, kinds) {
  const turkeyX = world.turkey.state.x;
  let best = null;
  let bestX = Infinity;
  for (const entity of world.obstacles.entities) {
    if (!entity.active) continue;
    if (!kinds.includes(entity.kind)) continue;
    const x = entity.x;
    if (x < turkeyX - 30 || x > turkeyX + LOOKAHEAD) continue;
    if (x < bestX) {
      bestX = x;
      best = entity;
    }
  }
  return best;
}

const GROUND_HAZARDS = ['fence', 'haybale', 'pumpkin', 'oven', KIND_KNIFE];

function nearestCorn(world) {
  const turkeyX = world.turkey.state.x;
  let best = null;
  let bestX = Infinity;
  for (const entity of world.obstacles.entities) {
    if (!entity.active || entity.kind !== KIND_CORN) continue;
    const x = entity.x;
    if (x < turkeyX || x > turkeyX + 170) continue;
    if (x < bestX) {
      bestX = x;
      best = entity;
    }
  }
  return best;
}

/** One step's input for the autopilot: jump, slide, or run straight through. */
export function autopilot(world) {
  const turkey = world.turkey.state;
  const ground = nearestOf(world, GROUND_HAZARDS);
  const branch = nearestOf(world, [KIND_BRANCH]);
  const haystack = nearestOf(world, [KIND_HAYSTACK]);
  // A branch closer than any ground hazard, and near: slide under it.
  if (branch) {
    const branchGap = branch.x - (turkey.x + 64);
    const groundGap = ground ? ground.x - (turkey.x + 64) : Infinity;
    if (branchGap < SLIDE_AT && branchGap < groundGap && turkey.y >= FIELD.groundY) {
      return { jump: false, slide: true };
    }
  }
  if (ground) {
    if (ground.kind === KIND_KNIFE && ground.phase === 'telegraph') {
      // Still falling from the sky: nothing to dodge yet.
    } else {
      const gap = ground.x - (turkey.x + 64);
      if (gap < JUMP_AT && turkey.y >= FIELD.groundY) return { jump: true, slide: false };
      if (gap < 90 && turkey.y < FIELD.groundY && turkey.jumps === 1) return { jump: true, slide: false };
    }
  }
  // Run through a haystack to hide; hop for high corn.
  if (haystack) {
    const gap = haystack.x - (turkey.x + 64);
    if (gap < 150) return { jump: false, slide: false };
  }
  const corn = nearestCorn(world);
  if (corn && corn.y < FIELD.groundY - 70 && turkey.y >= FIELD.groundY) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

function simulate(world, seconds, untilDistance = Infinity, untilOver = false) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const input = autopilot(world);
    const result = world.step(STEP, input.jump, input.slide);
    if (world.state.distance >= untilDistance) break;
    if (untilOver && (result.events & EVENT_OVER || result.events & EVENT_ESCAPED)) break;
    if (world.state.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Any unknown name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    simulate(world, 16);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    simulate(world, 400, 780);
    simulate(world, 3);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'escaped') {
    simulate(world, 900, GOAL_DISTANCE, true);
    const escaped = world.state.escaped;
    return { screen: escaped ? SCREEN_ESCAPED : SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  if (name === 'caught') {
    simulate(world, 900, Infinity, true);
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  for (let index = 0; index < 4 / STEP; index += 1) world.attract(STEP);
  return { screen: SCREEN_TITLE, best: 0 };
}
