// Shared visual language. Colours are CSS hex strings so the DOM UI and Three.js
// can both use them directly. The model never depends on this file.

export const WORLD_RADIUS = 5; // Three.js units per model unit (model sphere radius = 1)

export const NODE = {
  glyphSize: 0.86,
  haloSize: 1.32,
  hoverGlyphScale: 1.08,
  labelHeight: 0.24,
  badgeHeight: 0.27,
  labelOffsetY: 0.72,
};

export const COLORS = {
  selected: '#ffffff',
  hover: '#b7ecff',
  target: '#dcc9ff',
  path: '#b79cff',
  pathActive: '#ffffff',
  pathSubcube: '#8c74d6',

  mutation: '#35d6ff',
  complement: '#ff5fd2',
  reversed: '#6ef08a',
  nuclear: '#ffd23f',

  guide: '#2b405f',
  guideFaint: '#1d2d47',
  equator: '#3e5a80',
  axis: '#4a6288',
  innerRing: '#4a6288',
  allEdges: '#3f6f9f',
  levelTorus: '#8fb8e8',
};

// Diverging spectrum: pure Yin (south) → balanced (equator) → pure Yang (north).
export const LEVEL_COLORS = [
  '#4c66ff',
  '#3d8fe0',
  '#45b8bf',
  '#b9c2cc',
  '#e3bd76',
  '#f2a54a',
  '#ffcf5c',
];

export function levelColor(yang) {
  return LEVEL_COLORS[Math.max(0, Math.min(6, yang))];
}
