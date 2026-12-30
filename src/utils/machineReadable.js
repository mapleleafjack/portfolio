import {
  KEY_PROJECTS,
  SKILLS,
  SIDE_PROJECTS,
  ALBUMS,
  HARDWARE_ITEMS,
  STRENGTHS,
  TRANSVERSAL_SKILLS,
} from '../data/index.js';

const PROFILE = {
  name: 'Jack Musajo',
  title: 'Software Engineer & Creative Technologist',
  summary: 'Software engineer building tools, interfaces, AI workflows and creative systems — from healthcare and fintech platforms to audio plugins and hardware experiments. Works across Python, TypeScript, C#, C++ and Java.',
  email: 'jack.musajo@gmail.com',
  github: 'https://github.com/mapleleafjack',
  linkedin: 'https://www.linkedin.com/in/chakri-musajo-somma',
};

const MONTHS = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

function normalizeOrigin(origin = '') {
  return String(origin || '').replace(/\/+$/, '');
}

function absoluteUrl(base, url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return base ? `${base}${url}` : url;
}

function periodStart(period = '') {
  const [start] = String(period).split('–');
  const [month, year] = start.trim().split(/\s+/);
  const monthIndex = MONTHS[month];
  if (!year || monthIndex === undefined) return 0;
  return Number(year) * 12 + monthIndex;
}

function buildExperience() {
  return KEY_PROJECTS
    .map((group) => {
      const lead = group.projects[0] || {};
      const detail = lead.detail || {};
      return {
        company: group.company,
        clients: group.clients || [group.company],
        role: detail.role || null,
        period: detail.period || null,
        projects: group.projects.map((project) => project.name),
        highlights: group.projects
          .filter((project) => project.impact)
          .map((project) => `${project.name}: ${project.impact}`),
      };
    })
    .sort((a, b) => periodStart(b.period) - periodStart(a.period));
}

function buildProjects(origin) {
  return KEY_PROJECTS.flatMap((group) =>
    group.projects.map((project) => {
      const detail = project.detail || {};
      const path = project.slug ? `/work/${project.slug}` : null;
      return {
        name: project.name,
        slug: project.slug || null,
        company: group.company,
        clients: group.clients || [group.company],
        role: detail.role || null,
        period: detail.period || null,
        description: project.description || null,
        impact: project.impact || null,
        tech: project.tech || [],
        overview: detail.overview || null,
        url: path ? absoluteUrl(origin, path) : null,
        liveUrl: project.url || detail.liveUrl || null,
        sections: detail.sections || [],
      };
    }),
  );
}

function buildSideProjects(origin) {
  return SIDE_PROJECTS.map((project) => ({
    name: project.name,
    description: project.description || null,
    url: absoluteUrl(origin, project.url || null),
    github: project.github || null,
  }));
}

export function buildPortfolioProfile(origin = '') {
  const base = normalizeOrigin(origin);
  return {
    name: PROFILE.name,
    title: PROFILE.title,
    summary: PROFILE.summary,
    email: PROFILE.email,
    url: base ? `${base}/` : '/',
    sameAs: [PROFILE.github, PROFILE.linkedin],
    skills: SKILLS,
    experience: buildExperience(),
    projects: buildProjects(base),
    sideProjects: buildSideProjects(base),
    strengths: STRENGTHS,
    transversalSkills: TRANSVERSAL_SKILLS,
    creative: {
      albums: ALBUMS.map((album) => ({
        title: album.title,
        artist: album.artist,
        trackCount: album.tracks.length,
      })),
      hardware: HARDWARE_ITEMS,
    },
  };
}

export function renderResumeJson(origin = '') {
  return `${JSON.stringify(buildPortfolioProfile(origin), null, 2)}\n`;
}

export function renderJsonLd(origin = '') {
  const base = normalizeOrigin(origin);
  const profile = buildPortfolioProfile(base);
  const person = {
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.title,
    description: profile.summary,
    email: `mailto:${profile.email}`,
    sameAs: profile.sameAs,
    knowsAbout: [...new Set(Object.values(profile.skills).flat())],
  };
  if (base) {
    person.url = `${base}/`;
    person.image = `${base}/images/og-card.png`;
  }
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: `${profile.name} — ${profile.title}`,
    description: profile.summary,
    mainEntity: person,
    hasPart: profile.projects.map((project) => ({
      '@type': 'CreativeWork',
      name: project.name,
      description: project.impact
        ? `${project.description} (${project.impact})`
        : project.description,
      author: { '@type': 'Person', name: profile.name },
      keywords: project.tech,
      ...(project.url ? { url: project.url } : {}),
    })),
  };
  if (base) data.url = `${base}/`;
  // Prevent a literal </script> in data from closing the inline tag.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function renderLlmsTxt(origin = '') {
  const base = normalizeOrigin(origin);
  const profile = buildPortfolioProfile(base);
  const lines = [];

  lines.push(`# ${profile.name} — ${profile.title}`, '');
  lines.push(`> ${profile.summary}`, '');
  lines.push('## Contact & links', '');
  lines.push(`- Email: [${profile.email}](mailto:${profile.email})`);
  lines.push(`- GitHub: ${profile.sameAs[0]}`);
  lines.push(`- LinkedIn: ${profile.sameAs[1]}`);
  if (base) lines.push(`- Portfolio: ${base}/`);
  lines.push(`- Structured profile: ${absoluteUrl(base, '/resume.json')}`);
  lines.push('');

  lines.push('## Experience', '');
  for (const exp of profile.experience) {
    const period = exp.period ? ` (${exp.period})` : '';
    lines.push(`- **${exp.company}** — ${exp.role}${period}. Projects: ${exp.projects.join(', ')}.`);
  }
  lines.push('');

  lines.push('## Selected work', '');
  for (const project of profile.projects) {
    const title = project.url ? `[${project.name}](${project.url})` : project.name;
    const impact = project.impact ? ` — **${project.impact}**` : '';
    lines.push(`- ${title} (${project.company}) — ${project.description}${impact}. Tech: ${project.tech.join(', ')}.`);
    if (project.overview) lines.push(`  ${project.overview}`);
  }
  lines.push('');

  lines.push('## Skills', '');
  for (const [category, items] of Object.entries(profile.skills)) {
    lines.push(`- **${category}**: ${items.join(', ')}.`);
  }
  lines.push('');

  lines.push('## Strengths', '');
  for (const strength of profile.strengths) {
    lines.push(`- **${strength.title}**: ${strength.text}`);
  }
  lines.push('');

  lines.push('## Side projects', '');
  for (const project of profile.sideProjects) {
    const title = project.url ? `[${project.name}](${project.url})` : project.name;
    lines.push(`- ${title} — ${project.description}`);
  }
  lines.push('');

  lines.push('## Creative', '');
  for (const album of profile.creative.albums) {
    lines.push(`- Album: "${album.title}" by ${album.artist} (${album.trackCount} tracks).`);
  }
  lines.push(`- Hardware: ${profile.creative.hardware.join('; ')}`);
  lines.push('');

  lines.push('## Machine-readable files', '');
  lines.push(`- Resume JSON: ${absoluteUrl(base, '/resume.json')}`);
  lines.push(`- LLM-friendly index: ${absoluteUrl(base, '/llms.txt')}`);
  lines.push('');

  return lines.join('\n');
}
