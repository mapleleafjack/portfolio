import test from 'node:test';
import assert from 'node:assert/strict';

import { DIAGRAM_GEOMETRY, layoutArchitectureDiagram } from '../architectureDiagramLayout.js';

const diagram = {
  columns: [
    { label: 'Client', nodes: [{ id: 'ui', title: 'UI', tone: 'accent' }] },
    {
      label: 'Backend',
      nodes: [
        { id: 'api', title: 'API' },
        { id: 'db', title: 'DB' },
      ],
    },
  ],
  edges: [
    { from: 'ui', to: 'api' },
    { from: 'api', to: 'db' },
    { from: 'ui', to: 'missing' },
  ],
};

test('layered diagram lays out columns left to right without overlapping nodes', () => {
  const layout = layoutArchitectureDiagram(diagram);
  const ui = layout.nodes.get('ui');
  const api = layout.nodes.get('api');
  const db = layout.nodes.get('db');

  assert.ok(ui.x < api.x, 'second column starts to the right of the first');
  assert.equal(api.x, db.x, 'nodes in a column share an x position');
  assert.ok(db.y >= api.y + DIAGRAM_GEOMETRY.nodeHeight, 'stacked nodes do not overlap');
  assert.ok(layout.width >= db.x + DIAGRAM_GEOMETRY.nodeWidth, 'width covers the last node');
  assert.ok(layout.height >= db.y + DIAGRAM_GEOMETRY.nodeHeight, 'height covers the lowest node');
});

test('edges resolve known nodes and skip edges with unknown ids', () => {
  const layout = layoutArchitectureDiagram(diagram);

  assert.equal(layout.edges.length, 2, 'edge with a missing node is dropped');
  const [crossColumn, sameColumn] = layout.edges;

  assert.match(crossColumn.path, /^M .* C /, 'cross-column edges use a curved path');
  assert.match(sameColumn.path, /^M .* L /, 'same-column edges use a vertical line');
  assert.ok(sameColumn.end.y > sameColumn.start.y, 'vertical edges point downward when the target is lower');
});
