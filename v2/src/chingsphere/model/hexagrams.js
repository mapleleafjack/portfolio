// Pure binary algebra of the hexagrams.
//
// A hexagram's `key` is a 6-bit integer: bit 0 is line 1 (bottom), bit 5 is line 6 (top).
// The key is purely structural and must never be confused with the King Wen number.

export const LINE_COUNT = 6;
export const FULL_MASK = (1 << LINE_COUNT) - 1;

export function keyFromLines(lines) {
  let key = 0;
  for (let i = 0; i < LINE_COUNT; i += 1) {
    if (lines[i] === '1' || lines[i] === 1) key |= 1 << i;
  }
  return key;
}

export function linesFromKey(key) {
  const lines = [];
  for (let i = 0; i < LINE_COUNT; i += 1) lines.push((key >> i) & 1);
  return lines;
}

export function linesStringFromKey(key) {
  return linesFromKey(key).join('');
}

export function yangCount(key) {
  return popcount(key);
}

export function popcount(value) {
  let n = value & FULL_MASK;
  let count = 0;
  while (n) {
    n &= n - 1;
    count += 1;
  }
  return count;
}

export function lineIndicesFromMask(mask) {
  const lines = [];
  for (let i = 0; i < LINE_COUNT; i += 1) {
    if (mask & (1 << i)) lines.push(i);
  }
  return lines;
}

export function flipLine(key, lineIndex) {
  return key ^ (1 << lineIndex);
}

export function hammingDistance(a, b) {
  return popcount(a ^ b);
}

export function complementaryKey(key) {
  return (~key) & FULL_MASK;
}

export function reversedKey(key) {
  let out = 0;
  for (let i = 0; i < LINE_COUNT; i += 1) {
    if (key & (1 << i)) out |= 1 << (LINE_COUNT - 1 - i);
  }
  return out;
}

// Nuclear hexagram: lower trigram = original lines 2,3,4; upper trigram = original lines 3,4,5.
export function nuclearKey(key) {
  const b = linesFromKey(key); // b[0] = line 1 ... b[5] = line 6
  const nuclear = [b[1], b[2], b[3], b[2], b[3], b[4]];
  return nuclear.reduce((out, bit, i) => (bit ? out | (1 << i) : out), 0);
}

export function mutationNeighboursForKey(key) {
  const neighbours = [];
  for (let i = 0; i < LINE_COUNT; i += 1) {
    neighbours.push({ line: i + 1, key: flipLine(key, i) });
  }
  return neighbours;
}

export function permutations(items) {
  if (items.length <= 1) return [items.slice()];
  const result = [];
  for (let i = 0; i < items.length; i += 1) {
    const rest = items.slice(0, i).concat(items.slice(i + 1));
    for (const tail of permutations(rest)) result.push([items[i], ...tail]);
  }
  return result;
}

// The k-dimensional sub-cube spanned by the lines that differ between two keys:
// every state reachable by flipping a subset of those lines, plus the single-line
// edges between those states. It holds all shortest paths at once: k! orderings,
// 2^k − 2 distinct intermediate states and k · 2^(k−1) edges.
export function mutationSubcubeBetweenKeys(fromKey, toKey) {
  const differing = lineIndicesFromMask(fromKey ^ toKey);
  const keys = [];
  for (let subset = 0; subset < 1 << differing.length; subset += 1) {
    let key = fromKey;
    for (let i = 0; i < differing.length; i += 1) {
      if (subset & (1 << i)) key = flipLine(key, differing[i]);
    }
    keys.push(key);
  }
  const edges = [];
  keys.forEach((key, subset) => {
    differing.forEach((lineIndex, i) => {
      if (subset & (1 << i)) return;
      edges.push({
        fromKey: key,
        toKey: keys[subset | (1 << i)],
        line: lineIndex + 1,
        lineIndex,
      });
    });
  });
  return { differing, keys, intermediateKeys: keys.slice(1, -1), edges };
}

// All shortest mutation paths between two keys.
// Every ordering of the differing lines is a valid path, so count = k! for k differing lines.
export function shortestPathsBetweenKeys(fromKey, toKey) {
  const diffMask = fromKey ^ toKey;
  const differing = lineIndicesFromMask(diffMask);
  if (differing.length === 0) {
    return [{ lines: [], keys: [fromKey], steps: [] }];
  }
  return permutations(differing).map((order) => {
    const keys = [fromKey];
    const steps = [];
    let current = fromKey;
    for (const lineIndex of order) {
      const next = flipLine(current, lineIndex);
      steps.push({ line: lineIndex + 1, lineIndex, fromKey: current, toKey: next });
      keys.push(next);
      current = next;
    }
    return { lines: order.map((i) => i + 1), keys, steps };
  });
}
