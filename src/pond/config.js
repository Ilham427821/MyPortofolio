export const IMG_W = 2752;
export const IMG_H = 1536;
export const ASSETS_BASE = '/assets/';

export const SAVE_KEY = 'seashore-pond-settings';

export const DEFAULTS = {
  birdCount: 2,
  birdSize: 0.78,
  birdSpeed: 1.36,
  birdBob: 1.11,
  idleDrift: 1.58,
  birdWhite: 0,
  koiCount: 18,
  koiSize: 0.61,
  koiSpeed: 2.05,
  fleeRadius: 329,
  fleeForce: 1.23,
  tailWiggle: 1.56,
  koiDepth: 0.36,
  rippleStrength: 1.06,
  rippleSize: 1.58,
  rippleLife: 0.974,
  waveSpeed: 3,
  refraction: 1.64,
  shine: 1.31,
  wake: 1.11,
  rain: 1,
  titleSize: 0.83,
  font: 2,
  cursorLight: 0.03,
  lightSize: 0.3,
  caustics: 0.6,
  causticSize: 0.94,
  causticSpeed: 1.32,
  glint: 1,
  sunGlow: 0.37,
  crumbs: 6,
  petals: 0,
  petalSize: 0.5,
  helloFont: 2,
  pixelRipples: 0.33,
  pixelSize: 3,
  crabCount: 4,
  crabSize: 0.85,
  crabSpeed: 1.0,
  shellCount: 9,
  shellSize: 0.9,
};

export const SLIDERS = [
  ['SEAGULLS'],
  ['birdCount', 'Seagulls', 0, 8, 1],
  ['birdSize', 'Seagull size', 0.5, 1.6, 0.01],
  ['idleDrift', 'Paddle speed', 0, 2, 0.01],
  ['birdSpeed', 'Rush to food', 0.2, 3, 0.01],
  ['crumbs', 'Crumbs per click', 0, 30, 1],
  ['birdBob', 'Bobbing', 0, 3, 0.01],
  ['birdWhite', 'Whiteness', 0, 1, 0.01],
  ['KOI'],
  ['koiCount', 'Koi', 0, 40, 1],
  ['koiSize', 'Koi size', 0.5, 1.8, 0.01],
  ['koiSpeed', 'Swim speed', 0.2, 3, 0.01],
  ['fleeRadius', 'Scare radius', 0, 700, 1],
  ['fleeForce', 'Scare strength', 0, 3, 0.01],
  ['tailWiggle', 'Tail wiggle', 0, 2.5, 0.01],
  ['koiDepth', 'Depth', 0, 0.8, 0.01],
  ['CRABS & SHELLS'],
  ['crabCount', 'Crabs', 0, 10, 1],
  ['crabSize', 'Crab size', 0.5, 1.6, 0.01],
  ['crabSpeed', 'Crab speed', 0.3, 2.5, 0.01],
  ['shellCount', 'Seashells', 0, 14, 1],
  ['shellSize', 'Seashell size', 0.5, 1.6, 0.01],
  ['WATER'],
  ['rippleStrength', 'Ripple strength', 0, 3, 0.01],
  ['rippleSize', 'Ripple size', 0.3, 3, 0.01],
  ['rippleLife', 'Ripple length', 0.95, 0.997, 0.001],
  ['waveSpeed', 'Wave speed', 1, 4, 1],
  ['refraction', 'Refraction', 0, 3, 0.01],
  ['shine', 'Shine', 0, 3, 0.01],
  ['wake', 'Bird wake', 0, 3, 0.01],
  ['rain', 'Rain drops', 0, 1, 0.01],
  ['PIXEL FX'],
  ['PETALTOGGLE'],
  ['petals', 'Cherry blossoms', 0, 3, 0.01],
  ['petalSize', 'Petal size', 0.25, 1.5, 0.01],
  ['pixelRipples', 'Pixel ripples', 0, 2, 0.01],
  ['pixelSize', 'Pixel size', 2, 5, 1],
  ['LIGHT'],
  ['cursorLight', 'Cursor light', 0, 2, 0.01],
  ['lightSize', 'Cursor light size', 0.3, 3, 0.01],
  ['caustics', 'Caustics', 0, 2, 0.01],
  ['causticSize', 'Caustic size', 0.3, 3, 0.01],
  ['causticSpeed', 'Caustic speed', 0, 3, 0.01],
  ['glint', 'Glint', 0, 2, 0.01],
  ['sunGlow', 'Sun glow', 0, 2, 0.01],
  ['TEXT'],
  ['FONTS'],
  ['HELLO'],
  ['titleSize', 'Title size', 0.4, 1.4, 0.01],
];

export const FONTS = [
  { label: 'Gloock', family: 'Gloock, Georgia, serif', w: 400, sx: 0.68 },
  { label: 'Editorial', family: '"DM Serif Display", Georgia, serif', w: 400, sx: 0.6 },
  { label: 'Instrument', family: '"Instrument Serif", Georgia, serif', w: 400, sx: 0.82 },
  { label: 'Italic', family: '"Instrument Serif", Georgia, serif', w: 400, sx: 0.82, style: 'italic' },
  { label: 'Soft', family: 'Fredoka, Inter, sans-serif', w: 700, sx: 1 },
];

export const HELLO_FONTS = [
  { label: 'Handwritten', family: 'Caveat, cursive', w: 500, k: 1.55 },
  { label: 'Script', family: '"Pinyon Script", cursive', w: 400, k: 1.6 },
  { label: 'Marker', family: '"Gochi Hand", cursive', w: 400, k: 1.35 },
  { label: 'Serif italic', family: '"Instrument Serif", Georgia, serif', w: 400, style: 'italic', k: 1.15 },
];

export const BIRD_HOME = [
  [675, 440, 1],
  [1925, 345, -1],
  [2355, 785, -1],
  [525, 1005, 1],
  [1380, 1180, 1],
  [1050, 300, -1],
  [1700, 1150, -1],
  [880, 760, 1],
];

export const KOI_START = [
  [525, 215, 160, 4],
  [1535, 305, 150, 0],
  [1035, 400, 30, 3],
  [350, 510, 95, 0],
  [870, 735, 165, 7],
  [2200, 480, 100, 4],
  [1950, 675, 145, 0],
  [745, 1200, 165, 0],
  [1375, 1290, 180, 4],
  [1600, 1290, -60, 0],
  [2285, 1140, -30, 1],
  [220, 1380, -140, 6],
  [1200, 900, 20, 2],
  [1800, 950, 200, 5],
  [600, 860, -20, 1],
  [2000, 420, 80, 2],
];

export const KOI_DIMS = [
  [335, 672],
  [335, 671],
  [335, 672],
  [334, 670],
  [337, 671],
  [335, 671],
  [336, 672],
  [425, 739],
];

export const PAL = {
  water: ['#2b6a86', '#3d86a0', '#5aa6bc', '#7cc4d4', '#a8e2ec', '#d4f5f8', '#f0fdff', '#ffffff'],
  waterNight: ['#0a1630', '#123063', '#1b5596', '#2a7fc4', '#45a9e3', '#86d3f5', '#cdf1ff', '#ffffff'],
  petal: ['#4a1832', '#8e3460', '#d26a94', '#f2a2c0', '#ffd2e2', '#fff4f8'],
  petalNight: ['#2a0e1e', '#5a2240', '#8e4a6c', '#b07a94', '#c9a0b4', '#ddc6d2'],
  crumb: ['#8a5a2a', '#c8904b', '#f0c987'],
};

export const BIRD_W0 = 444 * 0.8;
export const BIRD_H0 = 322 * 0.8;

export const CRAB_W0 = 152;
export const CRAB_H0 = 128;

export const SHELL_W0 = 112;
export const SHELL_H0 = 112;

// [x, y, headingDeg] shallow shoreline & pond floor starting spots for beach crabs
export const CRAB_START = [
  [685, 620, 20],
  [2080, 960, -145],
  [1120, 1260, -15],
  [1890, 410, 130],
  [790, 1120, -40],
  [2220, 660, 175],
  [1450, 340, 80],
  [1620, 1240, -110],
  [540, 860, 10],
  [2020, 560, 155],
];

// [x, y, variant(0 scallop, 1 conch, 2 pearl clam), scale, rotDeg]
export const SHELL_SPOTS = [
  [620, 520, 0, 1.05, -22],
  [590, 950, 2, 1.0, 18],
  [820, 1240, 1, 0.96, 35],
  [1510, 290, 2, 0.94, -14],
  [2170, 460, 0, 1.08, 28],
  [2290, 840, 1, 1.02, -40],
  [1940, 1170, 2, 1.06, 12],
  [1240, 1310, 0, 0.95, -8],
  [930, 430, 1, 0.9, 44],
  [1750, 1280, 0, 0.92, -32],
  [2340, 620, 2, 0.9, 25],
  [730, 320, 0, 0.88, 16],
  [1840, 280, 1, 0.92, -26],
  [1110, 1190, 2, 0.88, -18],
];

export const fmtSetting = (v) =>
  Math.abs(v) >= 10 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(2);
