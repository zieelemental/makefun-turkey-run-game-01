// The farmer: the chase itself. He runs behind the turkey at a gap that shrinks when the
// turkey stumbles and grows when it grabs corn, hides, or threads a near miss. He has three
// moods: chasing, searching (confused, after a haystack hide) and lunging (close enough to
// smell dinner). The world owns the gap; this file owns how he looks and moves with it.
import { FARMER, FIELD } from './config.js';

export const MODE_CHASE = 'chase';
export const MODE_SEARCH = 'search';
export const MODE_LUNGE = 'lunge';

export function createFarmer() {
  const state = {
    gap: FARMER.startGap,
    mode: MODE_CHASE,
    searchTimer: 0,
    runPhase: 0,
    spotted: false,
  };

  function reset() {
    state.gap = FARMER.startGap;
    state.mode = MODE_CHASE;
    state.searchTimer = 0;
    state.runPhase = 0;
    state.spotted = false;
  }

  /** The farmer's screen x: the turkey's x minus the gap. */
  function screenX(turkeyX) {
    return turkeyX - state.gap;
  }

  /** True when the farmer is close enough to grab the turkey. */
  function caught() {
    return state.gap <= FARMER.catchGap;
  }

  /**
   * One step. `dt` seconds; `events` tells what the turkey just did (a hide starts a
   * search). Returns 'spotted' the moment the farmer gets dangerously close.
   */
  function update(dt, speed, didHide) {
    let event = '';
    state.runPhase += dt * (speed / 30);
    if (didHide) {
      state.mode = MODE_SEARCH;
      state.searchTimer = FARMER.searchTime;
    }
    if (state.mode === MODE_SEARCH) {
      state.searchTimer -= dt;
      if (state.searchTimer <= 0) state.mode = MODE_CHASE;
    } else if (state.gap < 130) {
      state.mode = MODE_LUNGE;
    } else {
      state.mode = MODE_CHASE;
    }
    // Passive pressure, paused while he searches; a lunge closes twice as fast.
    if (state.mode === MODE_SEARCH) {
      // He stands still, looking around: no gain.
    } else if (state.mode === MODE_LUNGE) {
      state.gap -= FARMER.pressure * 2.2 * dt;
    } else {
      state.gap -= FARMER.pressure * dt;
    }
    if (state.gap < 130 && !state.spotted) {
      state.spotted = true;
      event = 'spotted';
    } else if (state.gap >= 170) {
      state.spotted = false;
    }
    return event;
  }

  /** The farmer falls back this many pixels (corn, near miss, hide). */
  function fallBack(pixels) {
    state.gap = Math.min(420, state.gap + pixels);
  }

  /** The farmer gains this many pixels (the turkey hit something). */
  function gain(pixels) {
    state.gap = Math.max(0, state.gap - pixels);
  }

  return { state, reset, screenX, caught, update, fallBack, gain };
}
