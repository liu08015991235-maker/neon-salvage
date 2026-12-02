// NEON SALVAGE — every tunable number and colour in one place.
// The field is a fixed logical stage; main.js scales it to the window.

export const FIELD = { width: 960, height: 540 };

export const PLAYER = {
  radius: 14,
  speed: 350,          // keyboard velocity, px/s
  mouseEase: 22,       // how hard the drone chases the pointer (1/s lerp rate)
  fireInterval: 0.15,  // seconds between shots
  startHull: 3,
  invulnerableTime: 1.6,
};

export const BULLET = { speed: 640, radius: 3, halfWidth: 2, length: 14 };

// Scrap comes in three sizes. `splits` is how many small pieces a kill breaks
// into; only the large hulls split. hp is hits to break.
export const SCRAP_TYPES = {
  large:  { radius: 34, hp: 3, score: 50, splits: 3, colour: '#ff5470' },
  medium: { radius: 22, hp: 2, score: 30, splits: 0, colour: '#ff9f43' },
  small:  { radius: 13, hp: 1, score: 20, splits: 0, colour: '#c86bff' },
};

export const CORE = {
  radius: 9,
  fallSpeed: 120,
  score: 250,          // flat points for a catch, before the multiplier
  multiplierStep: 0.5, // a catch raises the chain multiplier by this much
  lifetime: 6,         // seconds before an uncaught core burns out
  dropChance: { large: 0.5, medium: 0.28, small: 0.1 },
};

export const MULTIPLIER = {
  max: 5,
  grazeStep: 0.25,     // a bullet that grazes a scrap raises it by this much
  grazeBand: 12,       // px outside a scrap's radius that still counts as a graze
};

// Wave n spawns `base + perWave * n` scrap, in groups, faster as n grows.
export const WAVES = {
  baseCount: 7,
  perWaveCount: 3,
  groupGap: 1.15,      // seconds between groups, shrinks with the wave
  groupGapFloor: 0.55,
  fallBase: 55,        // fall speed of a fresh wave-1 scrap, px/s
  fallPerWave: 9,
  fallJitter: 35,
};

export const COLOURS = {
  space: '#04060f',
  star: '#8fd8ff',
  player: '#37f4ff',
  playerCore: '#eaffff',
  bullet: '#aefcff',
  core: '#ffd94d',
  coreHot: '#fff3b0',
  text: '#d9fbff',
  dim: '#5b7a94',
  danger: '#ff3b5c',
  banner: '#ffe74c',
};
