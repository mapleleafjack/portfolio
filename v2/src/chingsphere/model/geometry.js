// Spherical geometry of the I Ching Sphere (model units: unit radius, Y up).
//
// Vertical coordinate  : latitude = (yangCount − 3) × 30°   (north pole = +90°, south = −90°)
// Horizontal coordinate: vector sum of the directions assigned to the Yang lines.
//   line 1 → 0°, line 2 → 60°, ..., line 6 → 300°  (in the horizontal XZ plane)
// A zero vector sum means the hexagram belongs on the central vertical axis.
//
// Every hexagram has two positions:
//   conceptual : the exact mathematical position required by the specification.
//   display    : conceptual + small visual spreads so co-located hexagrams stay
//                individually visible and selectable. Display offsets are chosen to
//                preserve antipodality of complementary hexagrams.

import { LINE_COUNT } from './hexagrams.js';

export const SPHERE_RADIUS = 1;
export const LATITUDE_STEP_DEG = 30;
export const LINE_DIRECTIONS_DEG = [0, 60, 120, 180, 240, 300];
export const ZERO_VECTOR_EPSILON = 1e-9;

// The six primary equatorial hexagrams sit on a smaller inner equatorial ring.
export const INNER_EQUATOR_RADIUS = 0.56;
// Display spread around the central axis for the eight internal hexagrams.
export const INTERNAL_RING_RADIUS = 0.14;
// Display spread (tangential, in degrees) for associated pairs on the outer equator.
export const PAIR_ANGULAR_OFFSET_DEG = 9.5;

export const EQUATORIAL_GROUPS = [
  { id: 1, primary: 41, associated: [22, 60] },
  { id: 2, primary: 11, associated: [18, 54] },
  { id: 3, primary: 32, associated: [48, 55] },
  { id: 4, primary: 31, associated: [47, 56] },
  { id: 5, primary: 12, associated: [17, 53] },
  { id: 6, primary: 42, associated: [21, 59] },
];

export const INTERNAL_GROUPS = {
  upper: { latitudeDeg: 30, ids: [30, 57, 58] },
  centre: { latitudeDeg: 0, ids: [63, 64] },
  lower: { latitudeDeg: -30, ids: [29, 51, 52] },
};

export const POLES = { north: 1, south: 2 };

// Display bearings around the central axis (degrees) for the internal hexagrams.
// Complements are placed 180° apart so antipodality survives the display spread.
export const INTERNAL_DISPLAY_ANGLES_DEG = {
  30: 90,
  57: 210,
  58: 330,
  29: 270,
  51: 30,
  52: 150,
  63: 0,
  64: 180,
};

const DEG2RAD = Math.PI / 180;

export function latitudeForYangCount(yang) {
  return (yang - 3) * LATITUDE_STEP_DEG;
}

export function lineDirection(lineIndex) {
  const angle = LINE_DIRECTIONS_DEG[lineIndex] * DEG2RAD;
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

export function resultantVector(bits) {
  let x = 0;
  let y = 0;
  for (let i = 0; i < LINE_COUNT; i += 1) {
    if (!bits[i]) continue;
    const dir = lineDirection(i);
    x += dir.x;
    y += dir.y;
  }
  return { x, y, magnitude: Math.hypot(x, y) };
}

export function longitudeFromResultant(resultant) {
  if (resultant.magnitude < ZERO_VECTOR_EPSILON) return null;
  const deg = Math.atan2(resultant.y, resultant.x) / DEG2RAD;
  return ((deg % 360) + 360) % 360;
}

export function equatorialGroupForId(id) {
  for (const group of EQUATORIAL_GROUPS) {
    if (group.primary === id) return { group, role: 'primary' };
    const index = group.associated.indexOf(id);
    if (index !== -1) return { group, role: 'associated', index };
  }
  return null;
}

function spherical(rho, latDeg, lonDeg) {
  const lat = latDeg * DEG2RAD;
  const y = SPHERE_RADIUS * Math.sin(lat);
  const surfaceRho = SPHERE_RADIUS * Math.cos(lat);
  const radius = rho === undefined ? surfaceRho : rho;
  if (lonDeg == null) return { x: 0, y, z: 0 };
  const lon = lonDeg * DEG2RAD;
  return { x: radius * Math.cos(lon), y, z: radius * Math.sin(lon) };
}

/**
 * Compute conceptual and display coordinates for a hexagram.
 * Pure function of its structural properties.
 */
export function computeHexagramGeometry({ id, yangCount, longitudeDeg }) {
  const latitudeDeg = latitudeForYangCount(yangCount);
  const isPole = yangCount === 0 || yangCount === 6;
  const isInternal = longitudeDeg == null && !isPole;
  const equatorial = equatorialGroupForId(id);
  const isPrimary = equatorial?.role === 'primary';
  const isAssociated = equatorial?.role === 'associated';

  let placement;
  if (isPole) placement = yangCount === 6 ? 'north-pole' : 'south-pole';
  else if (isInternal) placement = 'internal-axis';
  else if (isPrimary) placement = 'inner-equator-ring';
  else if (isAssociated) placement = 'outer-equator';
  else placement = 'surface';

  // --- conceptual position -------------------------------------------------
  let conceptual;
  if (isInternal) {
    // On the central vertical axis: zero horizontal radius.
    conceptual = spherical(0, latitudeDeg, null);
  } else if (isPole) {
    conceptual = spherical(0, latitudeDeg, null);
  } else if (isPrimary) {
    conceptual = spherical(INNER_EQUATOR_RADIUS, latitudeDeg, longitudeDeg);
  } else {
    conceptual = spherical(undefined, latitudeDeg, longitudeDeg);
  }

  // --- display position (conceptual + spread) -------------------------------
  let display = { ...conceptual };
  if (isInternal) {
    const angle = INTERNAL_DISPLAY_ANGLES_DEG[id] * DEG2RAD;
    display = {
      x: INTERNAL_RING_RADIUS * Math.cos(angle),
      y: conceptual.y,
      z: INTERNAL_RING_RADIUS * Math.sin(angle),
    };
  } else if (isAssociated) {
    const sign = equatorial.index === 0 ? -1 : 1;
    display = spherical(undefined, 0, longitudeDeg + sign * PAIR_ANGULAR_OFFSET_DEG);
  }

  return {
    latitudeDeg,
    longitudeDeg: longitudeDeg == null ? null : longitudeDeg,
    displayLongitudeDeg:
      isInternal
        ? INTERNAL_DISPLAY_ANGLES_DEG[id]
        : isAssociated
          ? normalizeDegrees(longitudeDeg + (equatorial.index === 0 ? -1 : 1) * PAIR_ANGULAR_OFFSET_DEG)
          : longitudeDeg,
    conceptualRadius: conceptualRadiusOf(conceptual, yangCount),
    placement,
    isInternal,
    isEquatorial: latitudeDeg === 0 && !isPole,
    equatorialGroup: equatorial ? equatorial.group.id : null,
    equatorialRole: equatorial ? equatorial.role : null,
    conceptual,
    display,
  };
}

function conceptualRadiusOf(point, yangCount) {
  if (yangCount === 0 || yangCount === 6) return 0;
  return Math.hypot(point.x, point.z);
}

export function normalizeDegrees(deg) {
  return ((deg % 360) + 360) % 360;
}

export function createLevels() {
  const levels = [];
  for (let yang = 0; yang <= LINE_COUNT; yang += 1) {
    const latitudeDeg = latitudeForYangCount(yang);
    levels.push({
      yang,
      yin: LINE_COUNT - yang,
      latitudeDeg,
      y: Math.sin(latitudeDeg * DEG2RAD) * SPHERE_RADIUS,
      radius: Math.cos(latitudeDeg * DEG2RAD) * SPHERE_RADIUS,
    });
  }
  return levels;
}
