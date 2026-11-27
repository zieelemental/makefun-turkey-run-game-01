// Input only: keyboard, mouse and touch, read as edge-triggered actions. The world never
// sees a key name, only what the player asked for: jump, slide, confirm, pause, mute.
export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let queued = 0;
  let slideHeld = false;
  let pointerDown = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code)) {
      press(ACTION_JUMP | ACTION_CONFIRM);
      event.preventDefault();
    } else if (SLIDE_KEYS.has(event.code)) {
      slideHeld = true;
      event.preventDefault();
    } else if (CONFIRM_KEYS.has(event.code)) {
      press(ACTION_CONFIRM);
      event.preventDefault();
    } else if (PAUSE_KEYS.has(event.code)) {
      press(ACTION_PAUSE);
    } else if (MUTE_KEYS.has(event.code)) {
      press(ACTION_MUTE);
    }
  }

  function onKeyUp(event) {
    if (SLIDE_KEYS.has(event.code)) slideHeld = false;
  }

  function onPointerDown(event) {
    pointerDown = true;
    press(ACTION_JUMP | ACTION_CONFIRM);
    event.preventDefault();
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });

  /** The actions queued since the last call, as a bitmask. */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  /** Whether the slide key (or touch) is held right now. */
  function sliding() {
    return slideHeld || pointerDown;
  }

  return { takeActions, sliding };
}
