export const DIAGRAM_GEOMETRY = {
  nodeWidth: 196,
  nodeHeight: 58,
  nodeGap: 16,
  columnGap: 56,
  padding: 18,
  labelHeight: 26,
};

function buildEdge(edge, nodes, geometry) {
  const source = nodes.get(edge.from);
  const target = nodes.get(edge.to);
  if (!source || !target || source.id === target.id) return null;

  const { nodeWidth, nodeHeight } = geometry;
  let start;
  let end;
  let path;

  if (source.column === target.column) {
    const downward = target.y > source.y;
    const x = source.x + nodeWidth / 2;
    start = { x, y: downward ? source.y + nodeHeight : source.y };
    end = { x, y: downward ? target.y : target.y + nodeHeight };
    path = `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
  } else {
    const forward = target.column > source.column;
    start = { x: forward ? source.x + nodeWidth : source.x, y: source.y + nodeHeight / 2 };
    end = { x: forward ? target.x : target.x + nodeWidth, y: target.y + nodeHeight / 2 };
    const control = Math.max(30, Math.abs(end.x - start.x) * 0.45) * (forward ? 1 : -1);
    path = `M ${start.x} ${start.y} C ${start.x + control} ${start.y}, ${end.x - control} ${end.y}, ${end.x} ${end.y}`;
  }

  const labelPoint = edge.label ? { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 } : null;
  return { ...edge, start, end, path, labelPoint };
}

export function layoutArchitectureDiagram(diagram, geometry = DIAGRAM_GEOMETRY) {
  const { nodeWidth, nodeHeight, nodeGap, columnGap, padding, labelHeight } = geometry;
  const columns = diagram?.columns ?? [];

  const columnBodies = columns.map((column) => {
    const count = column.nodes?.length ?? 0;
    return count === 0 ? 0 : count * nodeHeight + (count - 1) * nodeGap;
  });
  const maxBody = Math.max(0, ...columnBodies);
  const width = padding * 2 + columns.length * nodeWidth + Math.max(0, columns.length - 1) * columnGap;
  const height = padding * 2 + labelHeight + maxBody;

  const nodes = new Map();
  columns.forEach((column, columnIndex) => {
    const x = padding + columnIndex * (nodeWidth + columnGap);
    const offset = (maxBody - columnBodies[columnIndex]) / 2;
    column.nodes.forEach((node, nodeIndex) => {
      const y = padding + labelHeight + offset + nodeIndex * (nodeHeight + nodeGap);
      nodes.set(node.id, { ...node, x, y, column: columnIndex });
    });
  });

  const edges = (diagram?.edges ?? [])
    .map((edge) => buildEdge(edge, nodes, geometry))
    .filter(Boolean);

  return { width, height, columns, nodes, edges };
}
