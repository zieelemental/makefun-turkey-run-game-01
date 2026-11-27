// A small seeded random generator (mulberry32), so a seed always deals the same run:
// the same ?seed=N stages the same screenshots, and the same world twice plays alike.
/** @returns a function that returns a float in [0, 1) from the given 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** True with the given probability. */
export function chance(random, probability) {
  return random() < probability;
}

/** One element of the array, picked at random. */
export function pick(random, array) {
  return array[Math.floor(random() * array.length)];
}
