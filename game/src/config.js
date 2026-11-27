// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How far, in metres, the turkey must run to reach the forest and escape. */
export const GOAL_DISTANCE = 1000;
/** Pixels of running per metre of distance. */
export const PX_PER_METRE = 40;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 56,
  jumpVelocity: -980,
  doubleJumpVelocity: -880,
  gravity: 2800,
  slideTime: 0.5,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** The farmer starts this far behind the turkey, in pixels on the screen. */
export const FARMER = {
  startGap: 300,
  /** Passive pressure: pixels per second the farmer gains just by chasing. */
  pressure: 5,
  /** Pixels the farmer gains when the turkey hits an obstacle. */
  hitGain: 85,
  /** Pixels the farmer loses when the turkey grabs corn. */
  cornLoss: 28,
  /** Pixels the farmer loses on a near miss. */
  nearLoss: 16,
  /** Pixels the farmer loses when the turkey hides in a haystack. */
  hideLoss: 160,
  /** Below this gap the farmer grabs the turkey: caught. */
  catchGap: 42,
  /** How long the farmer searches, confused, after a haystack hide. */
  searchTime: 1.6,
};

/** Base scroll speed and how it grows with distance. */
export const SPEED = { start: 330, perMetre: 0.22, max: 520 };

/** Stages: farmyard, barn, kitchen. Each names its spawn table and speed multiplier. */
export const STAGES = [
  { name: 'The Farmyard', from: 0, speed: 1.0, spawnGap: 1.05, knives: false, ovens: false },
  { name: 'The Barn', from: 300, speed: 1.12, spawnGap: 1.05, knives: true, ovens: false },
  { name: 'The Kitchen', from: 700, speed: 1.18, spawnGap: 0.95, knives: true, ovens: true },
];

export const OBSTACLE = {
  fence: { width: 46, height: 74 },
  haybale: { width: 76, height: 66 },
  pumpkin: { width: 46, height: 44 },
  branch: { width: 90, height: 30, hangY: 70 },
  oven: { width: 128, height: 96 },
  knife: { width: 34, height: 58 },
  corn: { size: 26 },
  haystack: { width: 110, height: 92 },
};

export const SCORE = { corn: 10, nearMiss: 5, metre: 1, escape: 500 };

export const PALETTE = {
  backdrop: '#20160e',
  // Farmyard: golden morning.
  skyTop: '#ffd98a',
  skyMid: '#ffb85e',
  skyLow: '#ff9e57',
  sun: '#fff3c4',
  cloud: '#fff7e6',
  hillFar: '#c98a4b',
  hillNear: '#a8662f',
  barn: '#8e3b22',
  barnRoof: '#6e2c18',
  fence: '#7a4a26',
  grass: '#7d9b3f',
  ground: '#8a5a2b',
  groundDark: '#6e4520',
  // Kitchen: warm interior.
  kitchenWall: '#e8b04b',
  kitchenWallLow: '#c98a3a',
  kitchenFloor: '#b4552d',
  kitchenTile: '#d98a4b',
  ovenBody: '#3a3f4a',
  ovenDoor: '#23262e',
  ovenFire: '#ff7a1a',
  ovenGlow: '#ffb347',
  // Shared.
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#b4552d', '#d2691e', '#e8a33c', '#c97b2d', '#a0522d'],
  head: '#f2e3c9',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#b8352c',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9a441',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#5a3a22',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  hay: '#e0b45c',
  hayDark: '#b98d3e',
  panel: '#2b1a10',
  panelEdge: '#e8a33c',
  text: '#fff6e6',
  muted: '#e8c9a0',
  danger: '#ff5a3c',
  good: '#9fe870',
  heart: '#ff5a6e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
