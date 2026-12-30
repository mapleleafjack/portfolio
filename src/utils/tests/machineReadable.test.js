import test from 'node:test';
import assert from 'node:assert/strict';

import { KEY_PROJECTS, SIDE_PROJECTS } from '../../data/index.js';
import {
  buildPortfolioProfile,
  renderJsonLd,
  renderLlmsTxt,
  renderResumeJson,
} from '../machineReadable.js';

const ORIGIN = 'https://example.com';

test('portfolio profile derives experience and absolute project URLs', () => {
  const profile = buildPortfolioProfile(ORIGIN + '/');
  const projectCount = KEY_PROJECTS.reduce((count, group) => count + group.projects.length, 0);

  assert.equal(profile.name, 'Jack Musajo');
  assert.equal(profile.url, `${ORIGIN}/`);
  assert.equal(profile.projects.length, projectCount);
  assert.equal(profile.projects[0].url, `${ORIGIN}/work/${profile.projects[0].slug}`);
  assert.equal(profile.experience.length, KEY_PROJECTS.length);
  assert.equal(profile.experience[0].company, 'EGC');
  assert.equal(profile.sideProjects.length, SIDE_PROJECTS.length);
  assert.equal(
    profile.sideProjects.find((project) => project.name.startsWith('Torus Knot')).url,
    `${ORIGIN}/torus/`,
  );
});

test('resume JSON is valid and contains the full structured profile', () => {
  const parsed = JSON.parse(renderResumeJson(ORIGIN));

  assert.equal(parsed.email, 'jack.musajo@gmail.com');
  assert.ok(parsed.skills.Languages.includes('Python'));
  assert.ok(parsed.projects.every((project) => project.overview));
  assert.ok(parsed.projects.some((project) => project.impact === '6h → 1h per document'));
  assert.ok(parsed.creative.albums.length > 0);
});

test('JSON-LD describes the profile page and escapes script-closing characters', () => {
  const jsonLd = renderJsonLd(ORIGIN);
  const data = JSON.parse(jsonLd);

  assert.equal(data['@type'], 'ProfilePage');
  assert.equal(data.url, `${ORIGIN}/`);
  assert.equal(data.mainEntity['@type'], 'Person');
  assert.equal(data.mainEntity.jobTitle, 'Software Engineer & Creative Technologist');
  assert.ok(data.mainEntity.knowsAbout.includes('Python'));
  assert.equal(data.hasPart.length, buildPortfolioProfile(ORIGIN).projects.length);
  assert.equal(jsonLd.includes('</script>'), false);
});

test('llms.txt lists profile, projects, skills and machine-readable files', () => {
  const text = renderLlmsTxt(ORIGIN);

  assert.ok(text.startsWith('# Jack Musajo — Software Engineer & Creative Technologist'));
  assert.ok(text.includes(`[LPA Extractor](${ORIGIN}/work/lpa-extractor)`));
  assert.ok(text.includes('## Experience'));
  assert.ok(text.includes('## Skills'));
  assert.ok(text.includes('## Side projects'));
  assert.ok(text.includes(`- Resume JSON: ${ORIGIN}/resume.json`));
  assert.ok(text.includes(`- LLM-friendly index: ${ORIGIN}/llms.txt`));
});
