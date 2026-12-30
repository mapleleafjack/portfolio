import test from 'node:test';
import assert from 'node:assert/strict';

import { KEY_PROJECTS } from '../index.js';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_COMPANIES,
  ACHIEVEMENT_COMPANY_BY_NAME,
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENT_LINKS,
  ACHIEVEMENT_SKILLS,
  ACHIEVEMENT_SKILL_LINKS,
  ACHIEVEMENT_THEMES,
  buildAchievementCompanies,
  buildAchievementLinks,
  buildAchievements,
  buildAchievementSkillLinks,
} from '../achievements.js';

const projectSlugs = new Set(
  KEY_PROJECTS.flatMap((group) => group.projects.map((project) => project.slug)),
);
const themeIds = new Set(ACHIEVEMENT_THEMES.map((theme) => theme.id));

test('achievements have unique ids, valid themes and project references', () => {
  const ids = new Set();
  for (const achievement of ACHIEVEMENTS) {
    assert.ok(!ids.has(achievement.id), `duplicate achievement id: ${achievement.id}`);
    ids.add(achievement.id);
    assert.ok(achievement.metric && achievement.summary, `${achievement.id} needs a metric and summary`);
    assert.ok(themeIds.has(achievement.theme), `${achievement.id} has unknown theme: ${achievement.theme}`);
    if (achievement.projectPage) {
      assert.ok(projectSlugs.has(achievement.slug), `${achievement.id} references unknown slug: ${achievement.slug}`);
    } else {
      assert.equal(achievement.slug, null, `${achievement.id} should not claim a project page`);
    }
    assert.ok(achievement.company && achievement.role && achievement.period, `${achievement.id} should carry metadata`);
    assert.ok(achievement.tech.length > 0, `${achievement.id} should carry tech`);
    assert.ok(achievement.detail?.sections?.length > 0, `${achievement.id} should carry the project detail for the card`);
  }
});

test('theme groups partition every achievement without empty groups', () => {
  const grouped = ACHIEVEMENT_GROUPS.flatMap((group) => group.achievements);
  assert.equal(grouped.length, ACHIEVEMENTS.length);
  for (const group of ACHIEVEMENT_GROUPS) {
    assert.ok(group.achievements.length > 0, `${group.id} has no achievements`);
  }
});

test('buildAchievements derives metadata and auto-includes projects with impact', () => {
  const synthetic = [
    {
      company: 'Acme',
      clients: ['Acme'],
      projects: [
        {
          name: 'Widget',
          slug: 'widget',
          description: 'A widget',
          impact: '2x faster',
          tech: ['React'],
          detail: {
            role: 'Engineer',
            period: '2025',
            overview: 'A widget overview',
            sections: [{ title: 'What I Built', content: 'Things' }],
          },
        },
      ],
    },
  ];

  const derived = buildAchievements(synthetic).find((achievement) => achievement.id === 'widget');
  assert.ok(derived, 'project with impact should appear in the achievements');
  assert.equal(derived.title, 'Widget');
  assert.equal(derived.metric, '2x faster');
  assert.equal(derived.theme, 'product-delivery');
  assert.equal(derived.company, 'Acme');
  assert.equal(derived.role, 'Engineer');
  assert.equal(derived.period, '2025');
  assert.equal(derived.slug, 'widget');
  assert.deepEqual(derived.tech, ['React']);
  assert.equal(derived.detail.overview, 'A widget overview');
  assert.equal(derived.detail.sections.length, 1);
});

test('skill and notion nodes are well-formed and connected', () => {
  const ids = new Set();
  for (const concept of ACHIEVEMENT_SKILLS) {
    assert.ok(concept.name, `${concept.id} needs a name`);
    assert.ok(!ids.has(concept.id), `duplicate concept id: ${concept.id}`);
    assert.ok(concept.kind === 'skill' || concept.kind === 'notion', `${concept.id} has unknown kind: ${concept.kind}`);
    ids.add(concept.id);
  }

  const achievementIds = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
  for (const achievement of ACHIEVEMENTS) {
    assert.ok(achievement.skills.length > 0, `${achievement.id} should connect to at least one skill/notion`);
    for (const skillId of achievement.skills) {
      assert.ok(ids.has(skillId), `${achievement.id} references unknown skill: ${skillId}`);
    }
  }

  const used = new Set(ACHIEVEMENT_SKILL_LINKS.map((link) => link.skill));
  for (const concept of ACHIEVEMENT_SKILLS) {
    assert.ok(used.has(concept.id), `${concept.id} is not connected to any achievement`);
  }

  const links = buildAchievementSkillLinks(ACHIEVEMENTS);
  assert.equal(links.length, ACHIEVEMENT_SKILL_LINKS.length);
  for (const link of links) {
    assert.ok(achievementIds.has(link.achievement), `unknown achievement in skill link: ${link.achievement}`);
    assert.ok(ids.has(link.skill), `unknown skill in skill link: ${link.skill}`);
  }
});

test('achievement links form a connected graph across curated, shared-project and shared-skill edges', () => {
  const seen = new Set();
  for (const [a, b] of ACHIEVEMENT_LINKS) {
    assert.ok(a !== b, 'achievement links must not be self-referential');
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    assert.ok(!seen.has(key), `duplicate achievement link: ${key}`);
    seen.add(key);
  }

  const linked = new Set(ACHIEVEMENT_LINKS.flat());
  for (const achievement of ACHIEVEMENTS) {
    assert.ok(linked.has(achievement.id), `${achievement.id} should link to at least one other achievement`);
  }

  // Highlights from the same project are linked.
  assert.ok(ACHIEVEMENT_LINKS.some(([a, b]) => [a, b].includes('credential-expiry-incident') && [a, b].includes('contact-profiles')));
  assert.ok(ACHIEVEMENT_LINKS.some(([a, b]) => [a, b].includes('security-quality-gates') && [a, b].includes('contact-profiles')));

  // Inline (non-project) achievements still link into the graph.
  for (const achievement of ACHIEVEMENTS.filter((item) => !item.projectPage)) {
    assert.ok(ACHIEVEMENT_SKILL_LINKS.some((link) => link.achievement === achievement.id), `${achievement.id} needs skill links`);
  }

  // The derived links are deterministic.
  assert.deepEqual(buildAchievementLinks(ACHIEVEMENTS), ACHIEVEMENT_LINKS);
});

test('company badges summarise employers and reuse brand logos', () => {
  const ids = new Set();
  const covered = new Set();
  for (const company of ACHIEVEMENT_COMPANIES) {
    assert.ok(company.id && company.name && company.period, `${company.name} needs an id, name and period`);
    assert.ok(!ids.has(company.id), `duplicate company id: ${company.id}`);
    ids.add(company.id);
    assert.equal(company.count, company.achievements.length);
    assert.equal(ACHIEVEMENT_COMPANY_BY_NAME.get(company.name), company);
    assert.ok(company.themes.length > 0, `${company.id} needs at least one theme`);
    for (const id of company.achievements) covered.add(id);
  }
  for (const achievement of ACHIEVEMENTS) {
    assert.ok(covered.has(achievement.id), `${achievement.id} is missing from the company badges`);
  }

  const blackrock = ACHIEVEMENT_COMPANIES.find((company) => company.name === 'BlackRock');
  assert.ok(blackrock.logo.includes('blackrock.com'), 'BlackRock should reuse the BRANDS logo');
  assert.ok(blackrock.url.includes('blackrock.com'));
  assert.equal(blackrock.period, 'Dec 2024 – Jun 2026');

  const egc = ACHIEVEMENT_COMPANIES.find((company) => company.name === 'EGC');
  assert.equal(egc.logo, null, 'EGC should use a monogram instead of the generic Railway favicon');
  assert.ok(egc.url.includes('railway.app'), 'EGC should still link to the EGC site');

  const independent = ACHIEVEMENT_COMPANIES.find((company) => company.name === 'Independent');
  assert.equal(independent.logo, null);
  assert.equal(independent.period, '2025 – 2026');

  assert.deepEqual(
    buildAchievementCompanies(ACHIEVEMENTS).map((company) => company.id),
    ACHIEVEMENT_COMPANIES.map((company) => company.id),
  );
});
