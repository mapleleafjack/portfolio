import test from 'node:test';
import assert from 'node:assert/strict';

import { KEY_PROJECTS } from '../index.js';

const HERO_SLUGS = ['lpa-extractor', 'egc', 'ai-dev-workflows', 'contact-profiles'];

const projectBySlug = (slug) =>
  KEY_PROJECTS.flatMap((group) => group.projects).find((project) => project.slug === slug);

test('hero case studies carry concrete metrics, a valid architecture diagram and a 400–700 word write-up', () => {
  for (const slug of HERO_SLUGS) {
    const project = projectBySlug(slug);
    assert.ok(project?.detail, `${slug} has a detail page`);
    const { detail } = project;

    assert.ok(detail.metrics?.length >= 3, `${slug} has at least three metrics`);
    for (const metric of detail.metrics) {
      assert.ok(metric.value && metric.label, `${slug} metric needs a value and a label`);
    }

    const nodeIds = new Set(detail.diagram.columns.flatMap((column) => column.nodes.map((node) => node.id)));
    assert.ok(nodeIds.size >= 3, `${slug} diagram has nodes`);
    assert.ok(detail.diagram.edges.length >= 1, `${slug} diagram has edges`);
    for (const edge of detail.diagram.edges) {
      assert.ok(nodeIds.has(edge.from) && nodeIds.has(edge.to), `${slug} edge ${edge.from}→${edge.to} resolves`);
    }

    const prose = [
      detail.overview,
      ...detail.sections.flatMap((section) => [section.content || '', ...(section.items || [])]),
    ].join(' ');
    const wordCount = (prose.match(/[A-Za-z0-9][A-Za-z0-9'’./+-]*/g) || []).length;
    assert.ok(wordCount >= 400 && wordCount <= 700, `${slug} write-up is 400–700 words (got ${wordCount})`);
  }
});
