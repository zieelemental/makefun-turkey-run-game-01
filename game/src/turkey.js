// The turkey: a runner with a jump, a double jump and a slide. It stays at a fixed
// screen x while the world scrolls past it; its y is its feet above the ground.
import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  const state = {
    x: TURKEY.x,
    y: FIELD.groundY,
    vy: 0,
    jumps: 0,
    sliding: false,
    slideTimer: 0,
    invulnerable: 0,
    runPhase: 0,
    hidden: 0,
    airborne: false,
  };

  function reset() {
    state.y = FIELD.groundY;
    state.vy = 0;
    state.jumps = 0;
    state.sliding = false;
    state.slideTimer = 0;
    state.invulnerable = 0;
    state.runPhase = 0;
    state.hidden = 0;
    state.airborne = false;
  }

  /** The turkey's collision box right now (lower and longer while sliding). */
  function box() {
    if (state.sliding) return { x: state.x - 6, y: state.y - TURKEY.height * 0.55, width: TURKEY.width + 12, height: TURKEY.height * 0.55 };
    return { x: state.x, y: state.y - TURKEY.height, width: TURKEY.width, height: TURKEY.height };
  }

  /**
   * One step. Returns 'jump', 'double' or 'land' when that happened, else ''.
   * `jumpPressed` is this step's edge; `slideHeld` is held down.
   */
  function update(dt, jumpPressed, slideHeld, speed) {
    let event = '';
    state.runPhase += dt * (speed / 34);
    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.hidden > 0) state.hidden = Math.max(0, state.hidden - dt);

    const onGround = state.y >= FIELD.groundY;
    if (onGround) {
      state.jumps = 0;
      if (state.airborne) {
        state.airborne = false;
        event = 'land';
      }
    }

    if (jumpPressed) {
      if (onGround) {
        state.vy = TURKEY.jumpVelocity;
        state.jumps = 1;
        state.airborne = true;
        state.sliding = false;
        event = 'jump';
      } else if (state.jumps === 1) {
        state.vy = TURKEY.doubleJumpVelocity;
        state.jumps = 2;
        event = 'double';
      }
    }

    // Holding slide keeps the turkey low for as long as it is held (no one-step
    // stand-up gap when the timer lapses); releasing it lets the slide run out.
    if (slideHeld && onGround) {
      state.sliding = true;
      state.slideTimer = TURKEY.slideTime;
    } else if (state.sliding) {
      state.slideTimer -= dt;
      if (state.slideTimer <= 0 || !onGround) state.sliding = false;
    }

    state.vy += TURKEY.gravity * dt;
    state.y += state.vy * dt;
    if (state.y >= FIELD.groundY) {
      state.y = FIELD.groundY;
      state.vy = 0;
    }
    return event;
  }

  return { state, reset, box, update };
}
