// Everything the turkey meets on the run: fences to jump, branches to slide under,
// ovens and falling carving knives in the kitchen, corn to grab, haystacks to hide in.
// Spawning follows the stage the world is in; every entity is pooled, nothing allocates
// while the game runs.
import { FIELD, OBSTACLE, STAGES } from './config.js';
import { chance, pick, range } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_HAYBALE = 'haybale';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_BRANCH = 'branch';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_HAYSTACK = 'haystack';

const POOL_SIZE = 48;
const SPAWN_X = FIELD.width + 80;

function makeEntity() {
  return { active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, phase: 'ground', timer: 0, vy: 0, passed: false, bob: 0 };
}

export function createObstacles(random) {
  const entities = [];
  for (let i = 0; i < POOL_SIZE; i += 1) entities.push(makeEntity());
  let spawnTimer = 1.0;

  function free() {
    for (let i = 0; i < entities.length; i += 1) if (!entities[i].active) return entities[i];
    return null;
  }

  function place(entity, kind, x, y, width, height) {
    entity.active = true;
    entity.kind = kind;
    entity.x = x;
    entity.y = y;
    entity.width = width;
    entity.height = height;
    entity.phase = 'ground';
    entity.timer = 0;
    entity.vy = 0;
    entity.passed = false;
    entity.bob = random() * Math.PI * 2;
  }

  function spawnGround(kind, def) {
    const entity = free();
    if (!entity) return;
    place(entity, kind, SPAWN_X, FIELD.groundY - def.height, def.width, def.height);
  }

  function spawnBranch() {
    const entity = free();
    if (!entity) return;
    const def = OBSTACLE.branch;
    place(entity, KIND_BRANCH, SPAWN_X, FIELD.groundY - def.hangY, def.width, def.height);
  }

  function spawnCornArc() {
    const baseX = SPAWN_X;
    for (let i = 0; i < 3; i += 1) {
      const entity = free();
      if (!entity) return;
      const lift = i === 1 ? 74 : 26;
      place(entity, KIND_CORN, baseX + i * 52, FIELD.groundY - OBSTACLE.corn.size - lift, OBSTACLE.corn.size, OBSTACLE.corn.size);
    }
  }

  function spawnCornLow() {
    for (let i = 0; i < 3; i += 1) {
      const entity = free();
      if (!entity) return;
      place(entity, KIND_CORN, SPAWN_X + i * 56, FIELD.groundY - OBSTACLE.corn.size - 6, OBSTACLE.corn.size, OBSTACLE.corn.size);
    }
  }

  /** A carving knife that telegraphs its landing, falls, and sticks in the ground. */
  function spawnKnife() {
    const entity = free();
    if (!entity) return;
    const def = OBSTACLE.knife;
    // Lands well ahead of the turkey, never on top of it.
    const x = range(random, 620, FIELD.width - 60);
    place(entity, KIND_KNIFE, x, -def.height - 30, def.width, def.height);
    entity.phase = 'telegraph';
    entity.timer = 0.55;
  }

  function spawnHaystack() {
    const entity = free();
    if (!entity) return;
    const def = OBSTACLE.haystack;
    place(entity, KIND_HAYSTACK, SPAWN_X, FIELD.groundY - def.height, def.width, def.height);
  }

  /** One spawn pick for the current stage: a hazard, food, or a hiding place. */
  function spawn(stageIndex) {
    const stage = STAGES[stageIndex];
    const roll = random();
    if (roll < 0.12) {
      spawnCornLow();
      return;
    }
    if (roll < 0.2) {
      spawnHaystack();
      return;
    }
    if (stage.knives && roll < 0.32) {
      spawnKnife();
      return;
    }
    if (stage.ovens && roll < 0.44) {
      spawnGround(KIND_OVEN, OBSTACLE.oven);
      return;
    }
    // Branches hang from trees: only in the barn stage, never in the kitchen.
    if (stageIndex === 1 && roll < 0.56) {
      spawnBranch();
      return;
    }
    const kind = pick(random, [KIND_FENCE, KIND_HAYBALE, KIND_PUMPKIN, KIND_FENCE]);
    const def = OBSTACLE[kind === KIND_FENCE ? 'fence' : kind === KIND_HAYBALE ? 'haybale' : 'pumpkin'];
    spawnGround(kind, def);
    if (chance(random, 0.45)) spawnCornArc();
  }

  /** Move everything with the scroll; knives fall once telegraphed. */
  function update(dt, speed, stageIndex) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawn(stageIndex);
      const stage = STAGES[stageIndex];
      spawnTimer = stage.spawnGap * range(random, 0.95, 1.3);
    }
    for (let i = 0; i < entities.length; i += 1) {
      const entity = entities[i];
      if (!entity.active) continue;
      // A knife hangs where it will land, warning the player, then drops straight
      // down and sticks. It only rides the world once it is stuck in the ground.
      if (entity.kind === KIND_KNIFE && entity.phase === 'telegraph') {
        entity.timer -= dt;
        if (entity.timer <= 0) entity.phase = 'falling';
        continue;
      }
      if (entity.kind === KIND_KNIFE && entity.phase === 'falling') {
        entity.vy += 4200 * dt;
        entity.y += entity.vy * dt;
        if (entity.y >= FIELD.groundY - entity.height) {
          entity.y = FIELD.groundY - entity.height;
          entity.phase = 'stuck';
        }
        continue;
      }
      entity.x -= speed * dt;
      if (entity.kind === KIND_CORN) entity.bob += dt * 4;
      if (entity.x + entity.width < -80) entity.active = false;
    }
  }

  function reset() {
    for (let i = 0; i < entities.length; i += 1) entities[i].active = false;
    spawnTimer = 1.0;
  }

  return { entities, update, reset };
}
