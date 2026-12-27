import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACHIEVEMENT_COMPANIES,
  ACHIEVEMENTS,
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENT_LINKS,
  ACHIEVEMENT_SKILLS,
  ACHIEVEMENT_SKILL_LINKS,
} from '../../../../data/achievements.js';
import {
  COMPANY_RADIUS,
  GRAPH_RADIUS,
  achievementLabelKey,
  buildAchievementConstellationLayout,
  buildAchievementGraphLayout,
  companyLabelKey,
  conceptLabelKey,
  themeLabelKey,
} from '../achievementGraphLayout.js';

const LAYOUTS = [
  ['graph', buildAchievementGraphLayout()],
  ['constellations', buildAchievementConstellationLayout()],
];

for (const [name, layout] of LAYOUTS) {
  test(`${name} layout distributes every theme, achievement and concept in 3D space`, () => {
    assert.ok(GRAPH_RADIUS > 0);
    const { nodes } = layout;
    assert.equal(nodes.length, ACHIEVEMENT_GROUPS.length + ACHIEVEMENTS.length + ACHIEVEMENT_SKILLS.length);

    const byKey = new Map(nodes.map((node) => [node.key, node]));
    assert.equal(byKey.size, nodes.length, 'node keys must be unique');

    for (const group of ACHIEVEMENT_GROUPS) {
      const hub = byKey.get(themeLabelKey(group.id));
      assert.equal(hub?.kind, 'theme');
      assert.equal(hub?.id, group.id);
    }

    for (const achievement of ACHIEVEMENTS) {
      const node = byKey.get(achievementLabelKey(achievement.id));
      assert.equal(node?.kind, 'achievement');
      assert.equal(node?.themeId, achievement.theme);
    }

    for (const concept of ACHIEVEMENT_SKILLS) {
      const node = byKey.get(conceptLabelKey(concept.id));
      assert.equal(node?.kind, concept.kind);
      assert.equal(node?.id, concept.id);
    }

    let maxZ = -Infinity;
    let minZ = Infinity;
    for (const node of nodes) {
      const radius = node.dir.length();
      assert.ok(radius <= 0.86, `${node.key} is outside the 3D graph volume (${radius.toFixed(3)})`);
      maxZ = Math.max(maxZ, node.dir.z);
      minZ = Math.min(minZ, node.dir.z);
    }
    assert.ok(maxZ - minZ > 0.5, `${name}: layout should spread nodes through 3D depth`);

    const themeZ = nodes
      .filter((node) => node.kind === 'theme')
      .map((node) => node.dir.z);
    assert.ok(Math.max(...themeZ) - Math.min(...themeZ) > 0.5, `${name}: themes should not sit on one plane`);

    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dist = nodes[i].dir.distanceTo(nodes[j].dir);
        assert.ok(dist > 0.09, `${name}: ${nodes[i].key} and ${nodes[j].key} overlap (${dist.toFixed(3)})`);
      }
    }
  });

  test(`${name} layout connects hubs, constellations, concepts and related achievements`, () => {
    const { nodes, edges } = layout;
    const byKey = new Map(nodes.map((node) => [node.key, node]));
    const kinds = new Set(['branch', 'cluster', 'link', 'uses']);
    const seenPairs = new Set();

    for (const edge of edges) {
      assert.ok(kinds.has(edge.kind), `unknown edge kind: ${edge.kind}`);
      assert.ok(byKey.has(edge.a) && byKey.has(edge.b), `edge references missing node: ${edge.a} → ${edge.b}`);
      const pair = edge.a < edge.b ? `${edge.a}|${edge.b}` : `${edge.b}|${edge.a}`;
      assert.ok(!seenPairs.has(pair), `duplicate edge: ${pair}`);
      seenPairs.add(pair);
    }

    const edgePairKinds = new Map(edges.map((edge) => {
      const pair = edge.a < edge.b ? `${edge.a}|${edge.b}` : `${edge.b}|${edge.a}`;
      return [pair, edge.kind];
    }));
    const edgeKindFor = (a, b) => {
      const pair = a < b ? `${a}|${b}` : `${b}|${a}`;
      return edgePairKinds.get(pair);
    };

    for (const group of ACHIEVEMENT_GROUPS) {
      const hubKey = themeLabelKey(group.id);
      for (const achievement of group.achievements) {
        assert.equal(
          edgeKindFor(hubKey, achievementLabelKey(achievement.id)),
          'branch',
          `${group.id} → ${achievement.id} should branch`,
        );
      }
    }

    for (const [a, b] of ACHIEVEMENT_LINKS) {
      assert.equal(
        edgeKindFor(achievementLabelKey(a), achievementLabelKey(b)),
        'link',
        `missing achievement link ${a} → ${b}`,
      );
    }

    for (const { achievement, skill } of ACHIEVEMENT_SKILL_LINKS) {
      assert.equal(
        edgeKindFor(achievementLabelKey(achievement), conceptLabelKey(skill)),
        'uses',
        `missing skill link ${achievement} → ${skill}`,
      );
    }

    assert.ok(!edges.some((edge) => edge.kind === 'frame'), 'the old tetrahedron frame should be gone');
  });

  test(`${name} layout anchors company badges on the outer polyhedron`, () => {
    const { nodes, companies } = layout;
    assert.equal(companies.length, ACHIEVEMENT_COMPANIES.length);
    const nodeKeys = new Set(nodes.map((node) => node.key));
    const themeNodes = nodes.filter((node) => node.kind === 'theme');
    const seenKeys = new Set();

    for (const company of companies) {
      assert.equal(company.key, companyLabelKey(company.id));
      assert.ok(!seenKeys.has(company.key), `duplicate company key: ${company.key}`);
      seenKeys.add(company.key);
      assert.ok(
        Math.abs(company.dir.length() - COMPANY_RADIUS) < 1e-6,
        `${company.id} badge should sit on the company ring (${company.dir.length().toFixed(3)})`,
      );
      assert.ok(company.achievements.length > 0, `${company.id} has no achievements`);
      for (const id of company.achievements) {
        assert.ok(
          nodeKeys.has(achievementLabelKey(id)),
          `${company.id} references missing achievement ${id}`,
        );
      }
      for (const theme of themeNodes) {
        assert.ok(
          company.dir.distanceTo(theme.dir) > 0.3,
          `${name}: ${company.id} badge crowds theme ${theme.id}`,
        );
      }
    }

    for (let i = 0; i < companies.length; i += 1) {
      for (let j = i + 1; j < companies.length; j += 1) {
        const dist = companies[i].dir.distanceTo(companies[j].dir);
        assert.ok(dist > 0.3, `${name}: company badges ${companies[i].id} and ${companies[j].id} overlap`);
      }
    }
  });

  test(`${name} layout is deterministic`, () => {
    const again = name === 'graph'
      ? buildAchievementGraphLayout()
      : buildAchievementConstellationLayout();
    assert.deepEqual(
      again.nodes.map((node) => [node.key, node.dir.toArray()]),
      layout.nodes.map((node) => [node.key, node.dir.toArray()]),
    );
    assert.deepEqual(again.edges, layout.edges);
    assert.deepEqual(
      again.companies.map((company) => [company.key, company.dir.toArray()]),
      layout.companies.map((company) => [company.key, company.dir.toArray()]),
    );
  });
}

test('graph and constellations layouts are distinct views of the same graph', () => {
  const graph = new Map(buildAchievementGraphLayout().nodes.map((node) => [node.key, node.dir]));
  const constellations = new Map(buildAchievementConstellationLayout().nodes.map((node) => [node.key, node.dir]));
  let moved = 0;
  for (const [key, position] of graph) {
    const other = constellations.get(key);
    if (other.distanceTo(position) > 0.12) moved += 1;
  }
  assert.ok(moved > graph.size / 2, 'layouts should place nodes differently');
});
