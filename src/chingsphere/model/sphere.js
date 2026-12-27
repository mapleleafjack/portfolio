// Builds the complete, immutable sphere model from the raw hexagram definitions.

import { HEXAGRAM_DEFS } from '../data/hexagrams.js';
import { TRIGRAM_BY_LINES } from '../data/trigrams.js';
import * as H from './hexagrams.js';
import * as G from './geometry.js';

export function createSphereModel() {
  const byKey = new Map();
  const byId = new Map();

  // Pass 1 — structural facts.
  const partials = HEXAGRAM_DEFS.map((def) => {
    const key = H.keyFromLines(def.lines);
    const lines = H.linesFromKey(key);
    if (H.linesStringFromKey(key) !== def.lines) {
      throw new Error(`Hexagram #${def.id}: lines string does not match its key`);
    }
    if (byKey.has(key)) throw new Error(`Duplicate binary configuration for #${def.id}`);
    const yang = H.yangCount(key);
    const resultant = G.resultantVector(lines);
    const longitudeDeg = G.longitudeFromResultant(resultant);
    const geometry = G.computeHexagramGeometry({ id: def.id, yangCount: yang, longitudeDeg });
    const lowerTrigram = TRIGRAM_BY_LINES[def.lines.slice(0, 3)];
    const upperTrigram = TRIGRAM_BY_LINES[def.lines.slice(3)];
    if (!lowerTrigram || !upperTrigram) throw new Error(`Hexagram #${def.id}: unknown trigram`);

    const partial = {
      id: def.id,
      name: def.name,
      chinese: def.chinese,
      key,
      lines,
      linesString: def.lines,
      yangCount: yang,
      yinCount: H.LINE_COUNT - yang,
      lowerTrigram,
      upperTrigram,
      resultant,
      ...geometry,
    };
    byKey.set(key, partial);
    byId.set(def.id, partial);
    return partial;
  });

  // Pass 2 — relations (need the complete key → hexagram index).
  const hexagrams = partials.map((hex) => {
    const mutationNeighbours = H.mutationNeighboursForKey(hex.key).map(({ line, key }) => ({
      line,
      id: byKey.get(key).id,
      key,
    }));
    return {
      ...hex,
      complementId: byKey.get(H.complementaryKey(hex.key)).id,
      reversedId: byKey.get(H.reversedKey(hex.key)).id,
      nuclearId: byKey.get(H.nuclearKey(hex.key)).id,
      mutationNeighbours,
    };
  });

  // Re-index after enrichment.
  byId.clear();
  byKey.clear();
  for (const hex of hexagrams) {
    byId.set(hex.id, hex);
    byKey.set(hex.key, hex);
  }

  // The 192 undirected single-line mutation edges.
  const mutationEdges = [];
  for (const hex of hexagrams) {
    for (const { line, id } of hex.mutationNeighbours) {
      if (hex.id < id) {
        mutationEdges.push({
          a: hex.id,
          b: id,
          line,
          aKey: hex.key,
          bKey: byId.get(id).key,
        });
      }
    }
  }

  const levels = G.createLevels().map((level) => {
    const ids = hexagrams.filter((h) => h.yangCount === level.yang).map((h) => h.id);
    return { ...level, ids, count: ids.length };
  });

  const internalIds = hexagrams.filter((h) => h.isInternal).map((h) => h.id);

  return {
    hexagrams,
    byId,
    byKey,
    mutationEdges,
    levels,
    internalIds,
    equatorialGroups: G.EQUATORIAL_GROUPS,
    poles: G.POLES,
    centre: [...G.INTERNAL_GROUPS.centre.ids],
    constants: {
      sphereRadius: G.SPHERE_RADIUS,
      innerEquatorRadius: G.INNER_EQUATOR_RADIUS,
      internalRingRadius: G.INTERNAL_RING_RADIUS,
    },

    /** All shortest mutation paths between two hexagram ids. */
    pathsBetween(fromId, toId) {
      const from = byId.get(fromId);
      const to = byId.get(toId);
      if (!from || !to) return [];
      return H.shortestPathsBetweenKeys(from.key, to.key).map((path) => ({
        lines: path.lines,
        steps: path.steps.map((step) => ({
          line: step.line,
          lineIndex: step.lineIndex,
          fromId: byKey.get(step.fromKey).id,
          toId: byKey.get(step.toKey).id,
        })),
        hexagramIds: path.keys.map((key) => byKey.get(key).id),
      }));
    },

    /** The sub-cube of every state and single-line edge spanned by the differing lines. */
    subcubeBetween(fromId, toId) {
      const from = byId.get(fromId);
      const to = byId.get(toId);
      if (!from || !to) return null;
      const subcube = H.mutationSubcubeBetweenKeys(from.key, to.key);
      return {
        differingLines: subcube.differing.map((i) => i + 1),
        hexagramIds: subcube.keys.map((key) => byKey.get(key).id),
        intermediateIds: subcube.intermediateKeys.map((key) => byKey.get(key).id),
        edges: subcube.edges.map((edge) => ({
          line: edge.line,
          lineIndex: edge.lineIndex,
          fromId: byKey.get(edge.fromKey).id,
          toId: byKey.get(edge.toKey).id,
        })),
      };
    },

    /** Distinct lines that differ between two hexagram ids (1-based line numbers). */
    changedLines(fromId, toId) {
      const from = byId.get(fromId);
      const to = byId.get(toId);
      if (!from || !to) return [];
      return H.lineIndicesFromMask(from.key ^ to.key).map((i) => i + 1);
    },
  };
}
