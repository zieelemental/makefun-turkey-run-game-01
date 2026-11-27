// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer's gap, the obstacles, spawning, collisions, score, lives, stages and the win.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react (sound, announcements) without the world knowing about screens or sound.
import { FIELD, FARMER, GOAL_DISTANCE, LIVES, PX_PER_METRE, SCORE, SPEED, STAGES, STEP } from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer, MODE_SEARCH } from './farmer.js';
import { createObstacles, KIND_CORN, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN } from './obstacles.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_HIDE = 8;
export const EVENT_NEAR = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_STAGE = 64;
export const EVENT_SPOTTED = 128;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const obstacles = createObstacles(random);
  const state = {
    score: 0,
    lives: LIVES,
    distance: 0,
    speed: SPEED.start,
    stage: 0,
    elapsed: 0,
    over: false,
    escaped: false,
    stageFlash: 0,
    hitFlash: 0,
    shake: 0,
    popups: [],
  };

  function stageIndexFor(distance) {
    let index = 0;
    for (let i = 0; i < STAGES.length; i += 1) if (distance >= STAGES[i].from) index = i;
    return index;
  }

  function reset() {
    turkey.reset();
    farmer.reset();
    obstacles.reset();
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.speed = SPEED.start;
    state.stage = 0;
    state.elapsed = 0;
    state.over = false;
    state.escaped = false;
    state.stageFlash = 0;
    state.hitFlash = 0;
    state.shake = 0;
    state.popups = [];
  }

  function popup(text, x, y, color) {
    state.popups.push({ text, x, y, color, life: 1.0 });
  }

  /** One fixed step. `jumpPressed` is this step's edge; `slideHeld` is held down. */
  function step(dt, jumpPressed, slideHeld) {
    let events = 0;
    state.elapsed += dt;
    const speed = Math.min(SPEED.max, SPEED.start + state.distance * SPEED.perMetre) * STAGES[state.stage].speed;
    state.speed = speed;
    state.distance += (speed * dt) / PX_PER_METRE;
    state.score += (speed * dt) / PX_PER_METRE * SCORE.metre * 0.1;

    const newStage = stageIndexFor(state.distance);
    if (newStage !== state.stage) {
      state.stage = newStage;
      state.stageFlash = 2.2;
      events |= EVENT_STAGE;
    }
    if (state.stageFlash > 0) state.stageFlash -= dt;
    if (state.hitFlash > 0) state.hitFlash -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);

    const turkeyEvent = turkey.update(dt, jumpPressed, slideHeld, speed);
    const farmerEvent = farmer.update(dt, speed, false);
    if (farmerEvent === 'spotted') events |= EVENT_SPOTTED;

    obstacles.update(dt, speed, state.stage);

    const box = turkey.box();
    const hidden = turkey.state.hidden > 0;
    for (const entity of obstacles.entities) {
      if (!entity.active) continue;
      if (entity.kind === KIND_CORN) {
        if (!hidden && overlaps(box, entity)) {
          entity.active = false;
          state.score += SCORE.corn;
          farmer.fallBack(FARMER.cornLoss);
          popup(`+${SCORE.corn}`, entity.x + entity.width / 2, entity.y, '#f2c94c');
          events |= EVENT_CORN;
        }
        continue;
      }
      if (entity.kind === KIND_HAYSTACK) {
        if (!hidden && turkey.state.y >= FIELD.groundY && overlaps(box, entity)) {
          entity.active = false;
          turkey.state.hidden = 1.2;
          farmer.fallBack(FARMER.hideLoss);
          farmer.update(0, speed, true);
          popup('HIDDEN!', entity.x + entity.width / 2, entity.y - 30, '#9fe870');
          events |= EVENT_HIDE;
        }
        continue;
      }
      // A falling knife can only hurt while it falls; a stuck one is a jump-over hazard.
      if (entity.kind === KIND_KNIFE && entity.phase !== 'stuck' && entity.phase !== 'falling') continue;
      if (hidden) continue;
      // Near miss: the hazard slips past while the turkey is just above it.
      if (!entity.passed && entity.x + entity.width < box.x) {
        entity.passed = true;
        const clearance = FIELD.groundY - entity.height - turkey.state.y;
        if (turkey.state.airborne && clearance > 0 && clearance < 26) {
          state.score += SCORE.nearMiss;
          farmer.fallBack(FARMER.nearLoss);
          popup(`CLOSE! +${SCORE.nearMiss}`, box.x + box.width / 2, box.y - 14, '#9fe870');
          events |= EVENT_NEAR;
        }
      }
      if (turkey.state.invulnerable > 0) continue;
      const hurtBox = entity.kind === KIND_OVEN
        ? { x: entity.x + 8, y: entity.y + 10, width: entity.width - 16, height: entity.height - 10 }
        : entity;
      if (overlaps(box, hurtBox)) {
        entity.active = false;
        state.lives -= 1;
        state.hitFlash = 0.35;
        state.shake = 0.5;
        turkey.state.invulnerable = 1.5;
        farmer.gain(FARMER.hitGain);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true;
          events |= EVENT_OVER;
          break;
        }
      }
    }

    if (!state.over && farmer.caught()) {
      state.over = true;
      events |= EVENT_OVER;
    }
    if (!state.over && state.distance >= GOAL_DISTANCE) {
      state.over = true;
      state.escaped = true;
      state.score += SCORE.escape;
      events |= EVENT_ESCAPED;
    }

    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const p = state.popups[i];
      p.x -= speed * dt;
      p.y -= 34 * dt;
      p.life -= dt * 0.9;
      if (p.life <= 0) state.popups.splice(i, 1);
    }
    return { events, turkeyEvent };
  }

  /**
   * The title screen's backdrop: the turkey runs and the farmyard scrolls, but nothing
   * can hit, score or end the run. Used behind the title panel.
   */
  function attract(dt) {
    state.elapsed += dt;
    const speed = SPEED.start;
    state.speed = speed;
    state.distance += (speed * dt) / PX_PER_METRE;
    if (state.distance > 240) {
      state.distance = 0;
      obstacles.reset();
    }
    turkey.state.runPhase += dt * (speed / 34);
    obstacles.update(dt, speed, 0);
  }

  reset();
  return {
    state, turkey, farmer, obstacles, reset, step, attract,
    get stageName() {
      return STAGES[state.stage].name;
    },
  };
}

export { STEP };
