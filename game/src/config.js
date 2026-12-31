// config.js — every number that defines the rink, the match and the feel of Sweep Shot Curling.
// One clear job: constants. Nothing here runs, moves or draws.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The sheet, seen from above, thrown left to right: hack on the left, house on the right.
export const SHEET = {
  left: 60,
  right: 1220,
  top: 96,
  bottom: 624,
  centerY: 360,
};

export const HACK = { x: 150, y: 360 };
export const TEE = { x: 1055, y: 360 }; // the button, centre of the house
export const BACK_LINE_X = 1115;
export const NEAR_HOG_X = 330;
export const FAR_HOG_X = 905;

// House rings, outer to button (pixels on screen).
export const HOUSE_RINGS = [
  { r: 150, color: '#c8442c' }, // 12-foot ring
  { r: 105, color: '#f4f1e6' }, // 8-foot ring
  { r: 60, color: '#2e6f8e' }, // 4-foot ring
  { r: 16, color: '#f4f1e6' }, // button
];

export const STONE_R = 15;
export const STONE_OUT_R = 165; // a stone counts only inside the house plus a stone radius

// Match format: a quick club match, 6 ends, 4 stones a side per end.
export const ENDS_TOTAL = 6;
export const STONES_PER_TEAM_PER_END = 4;

// Throw physics: power 0..1 maps to launch speed, friction slows the stone,
// sweeping cuts friction and tames the curl.
export const THROW = {
  minSpeed: 150, // px per second, a soft guard
  maxSpeed: 530, // px per second, a full take-out weight
  friction: 58, // px per second squared on clean ice
  sweepFriction: 26, // px per second squared while sweeping
  curl: 3.0, // lateral px per second squared: a soft draw bends ~50px, a take-out barely bends
  sweepCurlFactor: 0.35, // sweeping straightens the line
  sweepNudge: 46, // px per second squared of steering while sweeping
  stopSpeed: 6, // below this the stone is at rest
  restBounce: 0.9, // collision restitution
};

export const TEAMS = {
  red: {
    id: 'red',
    name: 'Ember Reds',
    short: 'RED',
    stone: '#d23b2e',
    stoneDark: '#8f1f16',
    handle: '#7a130c',
    human: true,
  },
  yellow: {
    id: 'yellow',
    name: 'Glacier Yellows',
    short: 'YEL',
    stone: '#f2b705',
    stoneDark: '#a67c00',
    handle: '#8a6500',
    human: false,
  },
};

export const AIM = {
  maxAngle: 0.5, // radians either side of straight down the sheet
  chargeSeconds: 2.0, // hold to charge the power bar, it ping-pongs
};

// How long a brush trail mark stays visible on the ice, in seconds.
export const TRAIL_LIFE = 6;
