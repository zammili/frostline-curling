// Frostline — every tuning number, colour and geometry value in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window.

export const VIEW = { width: 1280, height: 720 };

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_SERIF = 'Georgia, "Times New Roman", serif';

/** Rink geometry, in logical pixels. The tee line sits at GEO.teeX on the centre line. */
export const GEO = {
  hudH: 86,
  ice: { x0: 30, y0: 96, x1: 1250, y1: 708 },
  centerY: 402,
  laneHalf: 100,
  teeX: 1078,
  backLine: 1152,
  hogLine: 530,
  delivery: { x: 112, y: 402 },
  releaseX: 208,
  aimLimit: 0.108,
  ring: { button: 8, four: 26, eight: 46, twelve: 70 },
  stoneR: 13,
  houseMax: 82,
};

/** Physics tuning: a constant ice drag, a curl that grows as the stone slows, and sweeping. */
export const PHYS = {
  dt: 1 / 120,
  drag: 96,
  sweepDrag: 0.86,
  curl: 15.5,
  curlSlow: 240,
  sweepCurl: 0.5,
  stopSpeed: 3.4,
  minSpeed: 120,
  maxSpeed: 800,
  chargeSeconds: 2.1,
  restit: 0.93,
  boardBounce: 0.42,
  tapDamp: 0.05,
};

export const TEAMS = [
  {
    id: 0,
    name: 'Aurora',
    short: 'AUR',
    club: 'Aurora Curling Club',
    color: '#2f6df2',
    dark: '#14306f',
    light: '#a9c6ff',
    handle: '#f5f8ff',
    ink: '#ffffff',
  },
  {
    id: 1,
    name: 'Borealis',
    short: 'BOR',
    club: 'Borealis Curling Club',
    color: '#f2a51e',
    dark: '#7d4d05',
    light: '#ffe0a3',
    handle: '#2a1a04',
    ink: '#1d1405',
  },
];

export const RULES = { ends: 4, stonesPerEnd: 5 };

export const PALETTE = {
  night: '#0a1524',
  iceOuter: '#1d3f63',
  iceOuterDark: '#132c49',
  iceLane: '#eaf3fb',
  iceLaneShade: '#d3e4f3',
  iceLine: '#7fa6c8',
  lineRed: '#d64545',
  lineBlue: '#2f6df2',
  hogRed: '#c33a3a',
  board: '#6b4a2f',
  boardLight: '#a8764a',
  ringRed: '#cf3f3f',
  ringWhite: '#f6f9fc',
  ringBlue: '#2d64c8',
  stoneBody: '#8d9299',
  stoneDark: '#5e646c',
  stoneLight: '#d7dce2',
  gold: '#f4c24a',
  panel: 'rgba(7, 20, 36, 0.86)',
  panelEdge: 'rgba(160, 200, 240, 0.35)',
  text: '#f2f7fd',
  muted: '#9db4cb',
  good: '#7be08a',
  warn: '#ffb454',
};

export const STORAGE_KEY = 'frostline.curling.v1';
