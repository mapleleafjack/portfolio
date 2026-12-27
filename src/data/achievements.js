import { BRANDS, KEY_PROJECTS } from './index.js';

export const ACHIEVEMENT_THEMES = [
  {
    id: 'ai-automation',
    name: 'AI & Automation',
    tagline: 'Practical LLM and automation leverage',
  },
  {
    id: 'product-delivery',
    name: 'Product Delivery',
    tagline: 'Shipping products that replace manual work',
  },
  {
    id: 'reliability',
    name: 'Reliability & Ownership',
    tagline: 'Owning systems and incidents end-to-end',
  },
  {
    id: 'public-service',
    name: 'Public Service',
    tagline: 'Services people depend on',
  },
  {
    id: 'creative-engineering',
    name: 'Creative Engineering',
    tagline: 'Independent hardware, sound and product experiments',
  },
];

// Skills and notions are graph nodes in their own right: they bridge themes
// and make the achievements readable as a knowledge graph.
export const ACHIEVEMENT_SKILLS = [
  { id: 'python', name: 'Python', kind: 'skill' },
  { id: 'react', name: 'React', kind: 'skill' },
  { id: 'llm-rag', name: 'LLM & RAG', kind: 'skill' },
  { id: 'cloud-iac', name: 'Cloud & IaC', kind: 'skill' },
  { id: 'api-data', name: 'APIs & Data', kind: 'skill' },
  { id: 'java-dotnet', name: 'Java & .NET', kind: 'skill' },
  { id: 'embedded', name: 'Embedded & PCB', kind: 'skill' },
  { id: 'audio', name: 'Sound & Audio', kind: 'skill' },
  { id: 'testing', name: 'Testing & Quality Gates', kind: 'skill' },
  { id: 'automation', name: 'Automation', kind: 'notion' },
  { id: 'product', name: 'Product Delivery', kind: 'notion' },
  { id: 'ownership', name: 'End-to-End Ownership', kind: 'notion' },
  { id: 'modernisation', name: 'Modernisation', kind: 'notion' },
  { id: 'incident-response', name: 'Incident Response', kind: 'notion' },
  { id: 'security-quality', name: 'Security & Quality', kind: 'notion' },
  { id: 'public-service', name: 'Public Services', kind: 'notion' },
  { id: 'mentoring', name: 'Mentoring & Standards', kind: 'notion' },
  { id: 'investigations', name: 'Forensic Debugging', kind: 'notion' },
  { id: 'knowledge', name: 'Knowledge & Docs', kind: 'notion' },
  { id: 'proposals', name: 'Proposals & Scoping', kind: 'notion' },
];

// Curated from the Obsidian vault / CV (2026). Highlights with a `slug` that
// matches a KEY_PROJECTS entry inherit company, role, period, tech and the full
// project detail from there; highlights without one carry their own detail.
const HIGHLIGHTS = [
  {
    slug: 'lpa-extractor',
    theme: 'ai-automation',
    metric: '6h → 1h',
    skills: ['python', 'llm-rag', 'cloud-iac', 'automation'],
    summary:
      'Built a RAG + LLM extraction pipeline for limited partnership agreements, cutting legal review time from 6 hours to about 1 hour per document. Now part of the legal team\'s standard workflow.',
  },
  {
    slug: 'breadkit',
    theme: 'ai-automation',
    metric: '8+ MCP workflows',
    skills: ['llm-rag', 'api-data', 'automation', 'mentoring', 'knowledge'],
    summary:
      'Adapted BlackRock\'s BreadKit AI development framework for the Jira/Bitbucket team — built the Atlassian MCP integration from scratch and published 8+ reusable workflows plus setup and contribution guides.',
  },
  {
    slug: 'bio-pipeline',
    theme: 'ai-automation',
    metric: 'Local → cloud',
    skills: ['python', 'cloud-iac', 'automation', 'testing'],
    summary:
      'Replaced manual local bio-analysis scripts with Nextflow pipelines triggered automatically by AWS S3 events, adding an audit trail, automated quality checks and Terraform-managed infrastructure.',
  },
  {
    id: 'productivity-os',
    title: 'Personal Productivity OS',
    theme: 'ai-automation',
    metric: '7+ AI workflows',
    company: 'Independent',
    role: 'Creator',
    period: '2025 – 2026',
    tech: ['Obsidian', 'Windsurf', 'DataviewJS', 'REST APIs', 'Jira', 'Bitbucket', 'TeamCity'],
    skills: ['automation', 'llm-rag', 'knowledge', 'ownership', 'api-data'],
    summary:
      'Built a personal productivity OS on Obsidian + Windsurf: live Jira/Bitbucket/TeamCity dashboards, AI-logged daily notes, objective-evidence tracking, 7+ custom AI workflows and ADHD-informed design principles.',
    detail: {
      subtitle: 'Independent — Obsidian & AI Developer Workflow System',
      overview:
        'Designed and documented a second-brain system for engineering work: Obsidian as working memory, Windsurf/Cascade as automated scribe, and REST APIs pulling live Jira, Bitbucket and TeamCity data. The system was designed around ADHD but codified as a reusable developer workflow guide.',
      sections: [
        {
          title: 'The System',
          items: [
            'PARA-lite Obsidian vault: daily notes, ticket notes, investigations, guides, project knowledge and objectives',
            'DataviewJS live dashboard syncing Jira tickets, Bitbucket PRs and TeamCity builds into Act / Watch / Parked lanes',
            'Daily note template with rotating self-care anchor, scheduled/recurring tasks, Done Today and Objective Evidence endpoint',
            'Objective Tracker aggregating #obj/ evidence for performance reviews',
          ],
        },
        {
          title: 'AI Workflows',
          items: [
            '7+ custom Cascade workflows: /pick-up-ticket, /dev-deploy, /container-deploy, /save-investigation, /refresh-dashboard, /refresh-sprint, /fill-objectives',
            'Automatic daily note logging — actions, wikilinks and investigation narratives written as work happens',
            'Vault README treated as a contract between engineer and AI (frontmatter, naming, structure conventions)',
          ],
        },
        {
          title: 'ADHD-Informed Design',
          items: [
            'Externalise memory, automate friction, structure starts, make work visible and reduce daily decisions',
            'ADHD Toolbox anchors, warning signs and reset protocol embedded in the daily template',
            'Written as an onboarding-friendly guide for other developers, not just a personal setup',
          ],
        },
        {
          title: 'Impact',
          content:
            'Reduced admin and context-switching cost, made invisible work visible in reviews, and produced a documented workflow and reusable prompt/workflow library.',
        },
      ],
    },
  },

  {
    slug: 'term-intelligence',
    theme: 'product-delivery',
    metric: 'PowerBI → product',
    skills: ['python', 'react', 'api-data', 'product', 'modernisation', 'knowledge'],
    summary:
      'Took Term Intelligence from a standalone PowerBI prototype to a polished platform feature — React micro-frontend, GraphQL and Snowflake, with asset-class filters and chart components. Handed over with full data-flow docs.',
  },
  {
    slug: 'egc',
    theme: 'product-delivery',
    metric: '12,757 records',
    skills: ['react', 'api-data', 'automation', 'product', 'ownership', 'modernisation', 'testing', 'knowledge'],
    summary:
      'Sole developer on EGC Core, a comic grading platform replacing spreadsheet operations — 12,757 ODS records migrated, 7-table PostgreSQL schema, FastAPI, React 19, unified search, audit trail and 16 Playwright E2E tests.',
  },
  {
    id: 'egc-fast-track',
    title: 'EGC Fast-Track Scanner POC',
    theme: 'product-delivery',
    metric: '11/11 barcodes',
    company: 'EGC (Freelance)',
    role: 'Sole Developer (Freelance)',
    period: 'Jun 2026 – Nov 2026',
    tech: ['Supabase', 'FastAPI', 'PWA', 'UPC/EAN/ISBN', 'Google Books', 'Metron/ComicVine'],
    skills: ['api-data', 'product', 'ownership', 'proposals', 'automation', 'modernisation'],
    summary:
      'Designed and validated EGC\'s Fast-Track barcode intake: a working POC resolved 11/11 real comic barcodes across US UPC+5, manga ISBN, Italian ISSN and indie ISBN, with a 4-stage waterfall lookup, auto-grading rule and a €3,500 commercial proposal.',
    detail: {
      subtitle: 'European Grading Company — Fast-Track Scanner App & Foundation DB',
      overview:
        'EGC\'s operations lead was spending ~75% of his time on manual keyboard entry of 300–350 new comics per month. I designed a mobile-first intake system that turns a barcode scan into a complete inventory record, validated the architecture with a working POC, and packaged it as a phased commercial proposal.',
      sections: [
        {
          title: 'The Problem',
          content:
            '300–350 comics arrive each month (15–20/day), all entered by hand. The existing flow lives in Excel/Google Sheets, with manual copy-paste to print sheets and client orders and Post-its as physical tracking.',
        },
        {
          title: 'Validated POC',
          items: [
            '11/11 real barcodes resolved: manga ISBN (One Piece), US UPC+5 (Spider-Man), Italian ISSN with double numbering (Dylan Dog), indie ISBN via Google Books and an ambiguous series with operator selection',
            'Local index of 1.6M comic issues with <10ms lookups once warmed, and <1ms for previously confirmed titles',
            'Every detection requires operator confirmation; corrections are stored permanently to improve accuracy',
            'Year-current arrivals automatically proposed as Grade 9.8 / Page Quality WHITE',
          ],
        },
        {
          title: 'Architecture',
          items: [
            'Camera PWA → 4-stage hybrid waterfall: Metron/ComicVine lookup → operator variant resolution → Google Books/ISBN fallback → manual fallback',
            'Deterministic 17-digit UPC + EAN-5 parsing (issue, variant, printing) with ambiguities treated as lookup hints, not hard keys',
            'Auto-grading rule, aggressive caching, Supabase/PostgreSQL foundation, gspread continuity bridge into Google Sheets',
            'Ownership protection: hosted on developer-owned Supabase/Vercel with JWT + RLS and a remote kill switch until final payment',
          ],
        },
        {
          title: 'Commercial Proposal',
          items: [
            'Fast-Track module: €3,500, 7–10 working days, 50% deposit / 50% at working demo; ~€10–15/month hosting',
            'Part of the 4-module EGC Core programme (€4,000 total): DB + migration €1,500, scanner + waterfall €1,000, self-learning catalogue + EAN-5/ISSN parsing €1,000, visual UX €500',
            'Technical validation report documented risks and mitigations before signing',
          ],
        },
        {
          title: 'Risks & Mitigations',
          items: [
            'EAN-5 supplement is physically separated on the cover and hard for phone cameras — dedicate 2–3 days to real-comic scanner testing and use a barcode library with explicit UPC+5 support',
            'Issue numbers >999 (Marvel/DC) fall back to a different lookup path',
            'Variant digit (0 vs 1) varies by publisher — always confirm with the operator',
            'ComicVine rate limits (~200 req/hour) — aggressive caching',
          ],
        },
      ],
    },
  },
  {
    id: 'egc-knowledge',
    title: 'EGC Core Knowledge Base',
    theme: 'product-delivery',
    metric: '10 docs · 8 plans',
    company: 'EGC (Freelance)',
    role: 'Sole Developer (Freelance)',
    period: 'Jun 2026 – Nov 2026',
    tech: ['Markdown', 'Obsidian', 'Dataview', 'Mermaid'],
    skills: ['knowledge', 'ownership', 'product', 'proposals', 'api-data'],
    summary:
      'Built EGC Core\'s living documentation: 10 knowledge-base docs, 8 module plans, UX and technical specs, a DEC-001→010 decision log and glossary — so scope, data model and client decisions stayed explicit across the build.',
    detail: {
      subtitle: 'European Grading Company — Documentation & Delivery System',
      overview:
        'The EGC build lived in a structured Obsidian knowledge base: reference documentation for every layer of the system, implementation plans with a dependency graph and hour budget, UX/technical specs, a decision log and a glossary. Documentation was written first and became the contract for delivery.',
      sections: [
        {
          title: 'Knowledge Base',
          items: [
            '10 reference docs: architecture, domain model (6 enums, business rules), 7-table database schema, REST API reference, ODS→PostgreSQL ingestion pipeline, frontend features, daily workflows, current-state roadmap, frontend refactor conventions and search',
            'Search reference: unified ILIKE across 5 fields, 5-level relevance ranking, 6 GIN trigram indexes',
            'Ingestion reference: 12,757 rows from 5 ODS sheets, 5,268 empty rows skipped, ~1,382 page-quality fixes, 56 title overlaps deduplicated, 2,220 signatures classified',
          ],
        },
        {
          title: 'Plans & Specs',
          items: [
            '8 module plans with dependency graph and ~30 h budget: schema/migrations, domain logic, ingestion, backend API, export, frontend PWA, open questions, interactive ingestion',
            'UX and technical specs: UX Spec v2, CopyForm UX & data flow, Copy vs Title boundary, Export Workflow v2, Gap Analysis, Operator flow & Human-in-the-Loop, Module 1 implementation plan, Module 2 barcode scanner, Fast-Track technical validation',
            'Operator workflow mapped end-to-end, including the seven manual failure points the platform removes',
          ],
        },
        {
          title: 'Decision Log & Glossary',
          items: [
            'DEC-001 → DEC-010: soft delete with 30-day retention, title dedup key, variants as separate titles, CHECK constraints over native enums, voto/voto_speciale mutual exclusion, editorial fields on titles, plus open blocking questions',
            'Canonical glossary: titolo, copia, batch, progressivo prefixes, #acapo# token, foglio types (Azzurro / Giallo / Extra / Extra Giallo)',
            'Consolidated open questions for the domain expert, with blockers separated from polish',
          ],
        },
        {
          title: 'Impact',
          content:
            'Spec-first delivery kept scope explicit, let the client answer async, and anchored the migration and 16 Playwright E2E tests in written, reviewable rules.',
        },
      ],
    },
  },
  {
    slug: 'dragon-platform',
    theme: 'product-delivery',
    metric: 'Bank of Ireland · Evri',
    skills: ['api-data', 'java-dotnet', 'product'],
    summary:
      'Built the white-labelling engine and drag-and-drop email designer behind Dragon — the communication automation platform used by Bank of Ireland, Hermes / Evri and other enterprise clients.',
  },
  {
    slug: 'sixs-social-care',
    theme: 'product-delivery',
    metric: '3 platforms',
    skills: ['java-dotnet', 'api-data', 'product'],
    summary:
      'Built and maintained a complete social care management platform for cooperatives — Java/Vaadin back-office, Android and Windows Phone companion apps published to their stores, NFC-based staff time-tracking and the APIs connecting them.',
  },
  {
    id: 'contact-drawers-spike',
    title: 'CI Contact Drawers Spike',
    theme: 'product-delivery',
    metric: '3-day spike',
    company: 'BlackRock',
    role: 'Senior Software Engineer',
    period: 'Dec 2024 – Jun 2026',
    tech: ['React', 'TypeScript', 'GraphQL', 'MongoDB', 'PostgreSQL'],
    skills: ['investigations', 'product', 'api-data', 'knowledge', 'proposals'],
    summary:
      'Ran a 3-day timeboxed spike on bringing profile drawers to CI Key Contacts and Executives — comparing both contact systems, privacy models and data gaps, estimating effort and recommending an architecture with a clear Foundation migration path.',
    detail: {
      subtitle: 'BlackRock / Preqin — CI Contact Profile Drawers Feasibility Spike',
      overview:
        'Could Preqin expand the Contact Profile Drawer beyond Firm Contacts to CI Key Contacts and Executives? I spent three days answering that with evidence: two contact systems compared, data gaps quantified, effort split by layer, and a recommendation product and engineering could act on.',
      sections: [
        {
          title: 'The Question',
          items: [
            'Two contact systems with no shared identifier: CI Key Contacts (PostgreSQL, .NET) and Firm Contacts (MongoDB, Python GraphQL)',
            'Privacy enforced server-side for Firm Contacts but consumer-enforced for CI contacts',
            'Foundation/Hasura was expected to replace custom resolvers — was it worth building now?',
          ],
        },
        {
          title: 'What I Investigated',
          items: [
            'Data coverage gaps and field-by-field comparison across both systems',
            'Effort estimate split into backend resolver, frontend drawer and design dependencies',
            'Architecture options and migration implications for the Foundation target',
            'Risk analysis of building a new resolver that would later be replaced',
          ],
        },
        {
          title: 'The Deliverable',
          items: [
            'A decision framework published to Confluence (SPPIP-264): comparison tables, effort estimates and numbered recommendations',
            'Recommended building the drawer now with a "swap the data source later, leave the frontend untouched" migration path',
            'Reusable spike-note structure adopted for later investigations',
          ],
        },
        {
          title: 'Outcome',
          content:
            'Gave product and engineering a clear, timeboxed answer instead of an open-ended debate, and became a reusable spike-note template for the team.',
        },
      ],
    },
  },
  {
    id: 'design-system-migration',
    title: 'UI Library & ADS Migration',
    theme: 'product-delivery',
    metric: 'UI upgrade + ADS map',
    company: 'BlackRock',
    role: 'Senior Software Engineer',
    period: 'Dec 2024 – Jun 2026',
    tech: ['React', 'TypeScript', 'Storybook', 'Module Federation', 'SCSS'],
    skills: ['react', 'product', 'modernisation', 'knowledge', 'ownership'],
    summary:
      'Resolved a breaking UI library upgrade across the Service Provider frontend — root cause, failing test fixes and a working Olive QA environment — and mapped the Aladdin Design System and Foundation migration path from Preqin\'s current stack.',
    detail: {
      subtitle: 'BlackRock / Preqin — Frontend Platform & Design System Migration',
      overview:
        'Worked at the seam between Preqin\'s legacy frontend and BlackRock\'s target platform: fixed a breaking component-library upgrade, and documented how Preqin Pro moves from its current data/UI stack to the Aladdin Design System and Foundation.',
      sections: [
        {
          title: 'UI Library Upgrade',
          items: [
            'Identified the root cause of breaking changes in the shared component library upgrade',
            'Fixed failing tests and produced a working Olive QA environment',
            'Supported the team through the component-library transition without blocking delivery',
          ],
        },
        {
          title: 'ADS Migration',
          items: [
            'Documented the migration from Preqin\'s Bootstrap-based ui-library and custom SCSS to BlackRock\'s Aladdin Design System',
            'Mapped the ADS deliverables: Storybook, NPM packages and demo pages complete; Artifactory connectivity pending in Phase 5 (Jun 2026)',
            'Described the impact on pro-service-providers-mfe, the web container shell and legacy MFEs',
          ],
        },
        {
          title: 'Architecture & Migration Awareness',
          items: [
            'Captured Preqin Pro\'s current → Foundation target architecture: EDP Snowflake → Ingestion → Postgres → Hasura GraphQL → MFEs and Broker (Iris)',
            'Identified legacy risks: out-of-support Elasticsearch, MongoDB and NeoSearch drivers; redundant CRM; duplicated identity transforms',
            'Connected the Foundation data migration with the ADS frontend migration as one full-stack modernisation',
          ],
        },
      ],
    },
  },

  {
    slug: 'contact-profiles',
    theme: 'reliability',
    metric: '6+ services',
    skills: ['python', 'react', 'api-data', 'ownership', 'mentoring', 'knowledge', 'investigations'],
    summary:
      'Owned the contact profile system end to end across Python, TypeScript and C#/.NET — two contact databases, a cross-MFE drawer via Module Federation and 17+ documented investigations.',
  },
  {
    id: 'sharepoint-oauth-incident',
    slug: 'contact-profiles',
    title: 'SharePoint OAuth Incident',
    theme: 'reliability',
    metric: '3,300 contacts',
    skills: ['incident-response', 'security-quality', 'ownership', 'investigations', 'knowledge'],
    summary:
      'Resolved a production incident where expired SharePoint OAuth secrets blocked ~3,300 contact records across 5 environments; wrote the token-renewal runbook now used for the 180-day rotation.',
  },
  {
    id: 'appsec-quality-gates',
    slug: 'contact-profiles',
    title: 'AppSec Triage & SonarQube',
    theme: 'reliability',
    metric: '5 findings triaged',
    skills: ['cloud-iac', 'incident-response', 'security-quality', 'ownership', 'mentoring', 'testing'],
    summary:
      'Led triage of 5 AI-flagged AppSec findings in the .NET contact API — IDOR, data integrity, DbContext concurrency and identity claims — and onboarded the service onto SonarQube quality gates via Terraform.',
  },
  {
    id: 'forensic-investigations',
    title: 'Forensic Investigations',
    theme: 'reliability',
    metric: '17+ investigations',
    company: 'BlackRock',
    role: 'Senior Software Engineer',
    period: 'Dec 2024 – Jun 2026',
    tech: ['Python', 'C#/.NET', 'TypeScript', 'GraphQL', 'MongoDB', 'PostgreSQL', 'SharePoint'],
    skills: ['investigations', 'api-data', 'knowledge', 'security-quality'],
    summary:
      'Documented 17+ cross-system investigations across React micro-frontends, GraphQL, .NET APIs, MongoDB, PostgreSQL, SharePoint and Snowflake — including the ~3,300-contact OAuth expiry and the 255-character SharePoint path limit behind the flagging sync failure.',
    detail: {
      subtitle: 'BlackRock / Preqin — Cross-System Investigation Practice',
      overview:
        'Debugged production incidents and data-flow mysteries across five or more services and four languages. Every investigation followed the same loop — observe → hypothesise → isolate → verify independently → document — turning each fix into a reusable diagnostic asset.',
      sections: [
        {
          title: 'The Method',
          items: [
            'Observe → hypothesise → isolate → verify independently → document',
            'Reproduce failures outside the application (e.g. manual Azure AD token request) rather than trusting in-app symptoms',
            'Correlate timelines (14 Nov failure vs 14 Oct deploy) and separate environment-specific behaviour from systemic faults',
            'Write timeboxed wrap-ups readable by non-technical stakeholders: what is broken, what was tried, what is blocked, the single unblocking action',
          ],
        },
        {
          title: 'Notable Investigations',
          items: [
            'SharePoint OAuth Expiry — ~3,300 contacts blocked across 5 environments; proved expired credential rotation was the root cause and coordinated the fix',
            'Flagging Sync Failure — proved the SharePoint 255-character path limit by testing 255 vs 280 chars, correlated all 8 failing rows to one pentest session, improved logging and fixed a GraphQL Accept header plus a missing runtime certificate',
            'Contacts Tab Olive Debug — traced MFE → GraphQL → Profile API → MongoDB and escalated with a complete diagnostic path',
            'gp-contact-data-api — production log analysis separating two independent pipeline issues',
            'CI Contact Visibility Rules — mapped visibility enforcement across .NET/PostgreSQL queries, DTO mapping and frontend rendering',
            'Toast Notifications across MFEs — documented the notistack singleton pattern across 4 repositories',
            'Portfolio Company Profile Olive crash, SP Contacts double-render, white/staging deploy missing, primary industry field and saved search investigations',
          ],
        },
        {
          title: 'Deliverables',
          items: [
            '17+ documented investigations, each with evidence and next actions',
            '5-scenario end-to-end test plan for the flagged-contact sync flow that found and fixed two bugs pre-release',
            'Runbooks for SharePoint token renewal (180-day rotation), production log checking and MongoDB access',
          ],
        },
        {
          title: 'Impact',
          content:
            'Shorter diagnosis time on cross-service issues, fixation on systemic causes instead of symptoms, and durable institutional memory for the team.',
        },
      ],
    },
  },
  {
    id: 'engineering-knowledge',
    title: 'Engineering Knowledge Base',
    theme: 'reliability',
    metric: '12+ guides · 9 patterns',
    company: 'BlackRock',
    role: 'Senior Software Engineer',
    period: 'Dec 2024 – Jun 2026',
    tech: ['Confluence', 'Markdown', 'Obsidian', 'DataviewJS'],
    skills: ['knowledge', 'mentoring', 'investigations', 'api-data'],
    summary:
      'Turned investigation findings and team practice into durable knowledge assets — 12+ operational guides, architecture docs, a team PR checklist, 9 code-review patterns and GraphQL naming conventions — published on Confluence.',
    detail: {
      subtitle: 'BlackRock / Preqin — Operational Knowledge & Engineering Standards',
      overview:
        'Built the team\'s reference shelf: architecture and domain docs, runbooks, onboarding guides and codified engineering standards. Most started as a ticket or investigation and were extracted into reusable, linkable knowledge.',
      sections: [
        {
          title: 'Architecture & Domain Docs',
          items: [
            'Preqin Pro current → Foundation target architecture, plus the Foundation EDP → Ingestion → Postgres → Hasura GraphQL pipeline',
            'Profile Type & Category data flow; Contact data sources at Preqin; Contacts ordering logic; MongoDB firm-type & visibility model; Portfolio Company data architecture',
            'Toast Notifications across MFEs (4 repositories); GraphQL naming conventions',
          ],
        },
        {
          title: 'Operational Runbooks',
          items: [
            '12+ guides: deploy & release with DB migration strategy, production log checking, MongoDB & Kubernetes, SharePoint token renewal, QA deploy to Olive',
            'Feature flags, TeamCity API, creating release tags, dev environment reference, Backstage dev portal and local MFE testing',
            'Service overview, known issues and debugging guide for preqin-pro-contactdata',
          ],
        },
        {
          title: 'Team Standards',
          items: [
            'Authored the team PR checklist: pre-code, pre-PR, description template, reviewer guidance and team norms',
            'Documented Team Ways of Working: small stacked PRs, BE/FE split, scope management, 500+ line pair review, naming conventions',
            'Maintained 9 code-review lessons with C#/Python examples — exception handling, return values over mutation, semantic naming, null-check hygiene and more',
            'BreadKit setup, workspace and contribution guides published to Confluence',
          ],
        },
        {
          title: 'Impact',
          content:
            'Adopted by the team for onboarding and debugging, published cross-team docs on Confluence, and reduced repeated questions and lost context.',
        },
      ],
    },
  },
  {
    id: 'quality-observability',
    title: 'Quality & Observability',
    theme: 'reliability',
    metric: 'Coverage gates + telemetry',
    company: 'BlackRock',
    role: 'Senior Software Engineer',
    period: 'Dec 2024 – Jun 2026',
    tech: ['pytest', 'MyPy', 'SonarQube', 'Terraform', 'TeamCity', 'Apollo', 'Heap'],
    skills: ['testing', 'cloud-iac', 'security-quality'],
    summary:
      'Moved testing and observability into the delivery pipeline: repo-level coverage tests in CI and review, SonarQube quality gates via Terraform, strict typing and Apollo–Heap telemetry for proactive post-deploy issue detection.',
    detail: {
      subtitle: 'BlackRock / Preqin — Engineering Quality & Observability',
      overview:
        'Made release confidence measurable: coverage gates, static checks, security quality gates and post-deploy telemetry across the Service Provider backend and frontend.',
      sections: [
        {
          title: 'Testing in the Pipeline',
          items: [
            'Shipped repo-level coverage tests in CI and brought coverage into the review flow',
            'Created and maintained pytest suites and strict MyPy typing across feature packages',
            'Designed a 5-scenario end-to-end test plan for the flagged-contact SharePoint sync flow, finding and fixing two bugs before release',
            'Wrote the local MFE testing guide as an onboarding and comms asset',
          ],
        },
        {
          title: 'Quality Gates',
          items: [
            'Onboarded preqin-pro-contactdata onto Terraform-defined ApplicationPipelines with SonarQube quality gates on pull requests',
            'Fed AppSec triage fixes (IDOR, data integrity, DbContext concurrency, weak identity claims) back into tests and PR checks',
            'Contributed to the team PR checklist and pre-review standards',
          ],
        },
        {
          title: 'Post-Deploy Telemetry',
          items: [
            'Implemented Apollo–Heap telemetry for proactive issue detection after deployment',
            'Used Heap analytics in the LPA Extractor to spot UX bottlenecks and adoption behaviour',
          ],
        },
        {
          title: 'Impact',
          content:
            'Earlier detection of regressions, fewer escaped defects and a shared quality baseline across backend and frontend repositories.',
        },
      ],
    },
  },

  {
    slug: 'housing-repairs',
    theme: 'public-service',
    metric: 'First council SaaS',
    skills: ['python', 'product', 'public-service', 'modernisation', 'mentoring', 'testing'],
    summary:
      'Built and launched Made Tech\'s first SaaS product — a GOV.UK housing repairs platform connecting council tenants with service suppliers, built with Next.js and Python.',
  },
  {
    slug: 'hackney-social-care',
    theme: 'public-service',
    metric: 'Public service restored',
    skills: ['react', 'api-data', 'java-dotnet', 'incident-response', 'security-quality', 'public-service', 'ownership', 'modernisation'],
    summary:
      'Joined the recovery squad after a cyberattack took down Hackney Council\'s Social Care service, rebuilding the application from backups with React, .NET and PostgreSQL to restore a critical public service.',
  },

  {
    id: 'bmo',
    title: 'BMO — Personal AI Companion',
    theme: 'creative-engineering',
    metric: 'ESP32 + GPT agent',
    company: 'Independent',
    role: 'Creator & Engineer',
    period: '2025 – 2026',
    tech: ['ESP32', 'Python', 'LLM', 'RAG', 'TTS', 'OLED'],
    skills: ['embedded', 'llm-rag', 'automation', 'ownership', 'audio'],
    summary:
      'Built an agentic AI companion combining a Python orchestration layer with an ESP32 client — autonomous context evaluation, event-driven actions, GPT tool calling, RAG over local Markdown data, persistent memory, device control and external service integrations.',
    detail: {
      subtitle: 'Independent — Agentic AI Hardware Companion',
      overview:
        'BMO is an always-on AI companion that lives on an ESP32 device with an OLED face and a Python brain. It decides when to act, calls tools, remembers context, answers questions from a local Markdown knowledge base and controls external services.',
      sections: [
        {
          title: 'What It Does',
          items: [
            'ESP32 hardware client with OLED display',
            'GPT agent loop with tool calling and event-driven actions',
            'Autonomous context evaluation — decides when a response is warranted',
            'RAG over local Markdown notes with persistent memory',
            'Spotify control, text-to-speech and a macOS menu bar companion app',
            'External service integrations and device control',
          ],
        },
        {
          title: 'Architecture',
          items: [
            'Python orchestration layer handling context, memory, tool selection and external integrations',
            'ESP32 client handling display, device I/O and simple local interactions',
            'Retrieval over local Markdown data for grounded answers',
            'Persistent memory across conversations and events',
          ],
        },
        {
          title: 'Hardware & Integration',
          content:
            'Wired the ESP32 display over SPI (SCL/D19, SDA/D23, RES/D4, DC/D2, CS/D15, BL/D32) and integrated the device with the Python layer for real-time state updates.',
        },
        {
          title: 'What I Learned',
          content:
            'Designing an agent that behaves well with tools, memory and hardware I/O is mostly about restraint: when to act, when to stay quiet, and how to keep latency low enough to feel present.',
        },
      ],
    },
  },
  {
    id: 'espoi',
    title: 'EsPoi — Programmable LED Poi PCB',
    theme: 'creative-engineering',
    metric: '40–60% BOM cut',
    company: 'Independent',
    role: 'Hardware Designer & Engineer',
    period: '2025',
    tech: ['ESP32-C3', 'EasyEDA', 'BQ24074', 'SMD 0603', 'BLE'],
    skills: ['embedded', 'ownership', 'product'],
    summary:
      'Designed the custom PCB for EsPoi — an ESP32-C3 / BQ24074 programmable LED poi with gyro-reactive effects, BLE control and POV animation — and standardised the BOM to 0603/0805 basic parts, cutting passive cost 40–60% and simplifying hand assembly.',
    detail: {
      subtitle: 'Independent Hardware — Programmable LED Juggling Poi',
      overview:
        'EsPoi is a custom ESP32 LED juggling prop with gyro-reactive effects, BLE control and POV animation. The hardware design included a full component-standardisation pass to make home assembly cheaper and less error-prone.',
      sections: [
        {
          title: 'Hardware Design',
          items: [
            'ESP32-C3 controller with addressable LED output and motion sensing',
            'BQ24074 power-path management for safe battery charging and runtime switching',
            'BLE control and POV animation firmware',
            'Schematic and PCB layout in EasyEDA',
          ],
        },
        {
          title: 'Component Standardization',
          items: [
            'Audited mixed 0402/0603/0805 passives: 15+ different part numbers, ~80% extended parts, estimated $2.50–3.00 per board and high hand-assembly complexity',
            'Standardised on a single manufacturer\'s 0603 (or beginner-friendly 0805) basic parts at ±1%, 100 mW',
            'Right-sized capacitors — e.g. 50V over-spec for 3.3V/5V decoupling, 22µF bulk rated at 6.3V instead of 10V',
            'Documented replacement parts, LCSC codes and cost impact in a standardisation report',
          ],
        },
        {
          title: 'Impact',
          content:
            'Projected 40–60% passive cost reduction, simpler hand assembly and a repeatable part-selection standard for future revisions.',
        },
      ],
    },
  },
  {
    id: 'av-installations',
    title: 'Reactive Bus Installations',
    theme: 'creative-engineering',
    metric: '4 reactive ceilings',
    company: 'Independent',
    role: 'Designer & Proposal Lead',
    period: '2026',
    tech: ['Raspberry Pi', 'Arduino', 'PIR Sensors', 'Addressable LEDs', 'Audio'],
    skills: ['embedded', 'audio', 'proposals', 'product'],
    summary:
      'Designed four reactive ceiling environments across two double-decker buses — liquid LED pipes, a living cloud ceiling, UV reactive space and a starry-night canopy — where PIR people tracking drives LEDs and code-generated audio in real time.',
    detail: {
      subtitle: 'Client Proposal — Reactive Multi-Sensory Bus Installations',
      overview:
        'A fully scoped, budgeted client proposal for two double-decker buses, each floor a distinct reactive environment where presence, movement and crowd density shape light and sound: "The space comes alive when you do."',
      sections: [
        {
          title: 'The Four Installations',
          items: [
            'Bus A ground — LED acrylic pipes: flowing liquid light, directional pulses following visitors, soft glassy drips and bass ripples',
            'Bus A top — Living cloud ceiling: proximity glow, storm mode when 3+ people gather, lightning arcs toward the nearest person, wind pads and thunder',
            'Bus B ground — UV reactive space: UV shapes wake on presence, LED strip strobes and colour streaks, silhouette tracing, percussive glitch textures',
            'Bus B top — Starry night canopy: twinkling LED net, star bursts above each visitor, constellation lines when 2–5 people move together, bells, harps and shimmers',
          ],
        },
        {
          title: 'How It Works',
          items: [
            'PIR motion sensors detect presence and crowd density in each zone',
            'Raspberry Pi per floor generates audio and sends LED commands',
            'Arduino drives addressable LED strips',
            'Stereo speaker pair per floor; audio generated in code (Pure Data / Sonic Pi / Python)',
            'Four installations total: 4 Raspberry Pis, 8 speakers, per-zone sensor coverage',
          ],
        },
        {
          title: 'Interaction Model',
          content:
            'Each floor maps triggers (person enters, walks, gathers) to a specific visual and audio response. Crowd density scales animation speed and audio texture, while calm states stay ambient and invitations to play emerge only when people engage.',
        },
        {
          title: 'Commercials',
          items: [
            'Full client proposal with interaction spec, technical architecture and budget breakdown',
            'Budget: £900 total — electronics £300, materials £400, audio equipment £100, coding £100',
            'Related proposal — Burning Tech: a festival tech tent where LED performers can configure/synchronise props, run a Burning Mountain logo LED show and get tech Q&A, with FlowToys sync ideas and power/network/locker requirements',
          ],
        },
      ],
    },
  },
  {
    id: 'bus-lighting',
    title: 'Reactive Bus Lighting System',
    theme: 'creative-engineering',
    metric: '3 lighting layers',
    company: 'Independent',
    role: 'Designer & Proposal Author',
    period: '2026',
    tech: ['Addressable LEDs', 'Radar Sensors', 'Microcontrollers', 'Audio'],
    skills: ['embedded', 'audio', 'proposals', 'product', 'ownership'],
    summary:
      'Authored a reactive vehicle lighting and audio proposal built in three layers — diffused light tubes, edge rails and a ceiling pixel net — driven by 3-zone radar sensing, pre-programmed idle/boarding/busy scenes and a separate audio amplifier/controller.',
    detail: {
      subtitle: 'Client Proposal — Reactive Vehicle Lighting & Audio',
      overview:
        'A second client proposal for a reactive bus interior: three lighting layers that respond to passenger movement, a 3-zone radar sensing system, pre-programmed scenes and full-coverage audio — designed for vehicle installation.',
      sections: [
        {
          title: 'Lighting Layers',
          items: [
            'Diffused light tubes across floor and ceiling: slow gradients when quiet, soft local pulses when passengers move',
            'Edge rails along left and right edges: ambient illumination and directional flow following movement',
            'Ceiling pixel net: sparse twinkling points with localised bursts near detected motion',
          ],
        },
        {
          title: 'Sensing & Control',
          items: [
            'Three radar sensors — front, middle, rear — detect presence and movement direction without cameras',
            'Centralised control with pre-programmed scenes: idle, boarding, busy',
            'Addressable LED strips on 12V DC with enclosed, fused power; low-profile vehicle-friendly wiring',
            'Comfortable brightness levels, no rapid flashing or strobe effects',
          ],
        },
        {
          title: 'Audio',
          content:
            'Even sound coverage with controllable playback for background music, announcements or synchronised audio, driven by a separate amplifier and controller.',
        },
        {
          title: 'Budget',
          content:
            'Full technical proposal including lighting layers, sensing, audio and control — budgeted at £900–£1,000.',
        },
      ],
    },
  },
  {
    id: 'field-of-changes',
    title: 'The Field of Changes',
    theme: 'creative-engineering',
    metric: '105 tests · deterministic core',
    company: 'Independent',
    role: 'Solo Developer & Designer',
    period: '2026',
    tech: ['React 18', 'TypeScript', 'Vite', 'IndexedDB/Dexie', 'Vitest'],
    skills: ['react', 'product', 'ownership', 'testing', 'knowledge'],
    summary:
      'Built a local-first I Ching consultation app with a deterministic core verified over 4,096 hexagram × mask combinations, physical/digital/manual/yarrow casting, structured readings, a 64-node mutation field, an IndexedDB journal and optional BYOK AI — 105 tests green.',
    detail: {
      subtitle: 'Independent Product — The Field of Changes',
      overview:
        'The Field of Changes is a quiet, local-first I Ching consultation app: casting, reading and journaling built on a deterministic structural core. The project is as much an engineering exercise in correctness, accessibility and editorial clarity as a product.',
      sections: [
        {
          title: 'Deterministic Core',
          items: [
            'Line values 6/7/8/9, reversible coin convention, transformations (complement, reverse, nuclear, pair, sequence, Unicode glyphs)',
            'Structural lenses (centrality, correctness, correspondence) and mutation field of 2^n nodes with edges adding exactly one change',
            'Exhaustive verification over 4,096 hexagram × mask combinations, cross-checked against an independent library',
            'Test suite grew from 60 to 105 green tests across phases',
          ],
        },
        {
          title: 'Experience',
          items: [
            'Casting methods: physical coins, digital coins, manual line entry and yarrow — all keyboard accessible',
            'Reading page with structural analysis, traditional text and editorial layers explicitly labelled',
            'Interactive mutation field (64 nodes over 7 levels) with selection, hover/focus, filtering and comparison',
            'Journal, explorer, study tools, compare readings, favourites, translation switch and optional BYOK AI',
            'IndexedDB/Dexie persistence with a serialised mutation queue',
          ],
        },
        {
          title: 'Craft & Quality',
          items: [
            'React 18 + TypeScript + Vite + Vitest; build and typecheck green throughout',
            'Reduced-motion compliance and keyboard-operable complex diagrams',
            'Ethical framing: repeated-question detection, guidance for medical/legal/financial/safety topics',
            'Phased refactors documented with a development log',
          ],
        },
        {
          title: 'Licensing & Data',
          items: [
            'Legge 1882 public-domain translation curated against Wikisource, fixing four OCR artefacts and adding 用九/用六 texts',
            'Optional CC0 modern translation layer kept separate from the Legge text',
            'Explicit licences and attribution; no runtime dependency on external services',
          ],
        },
      ],
    },
  },
];

export function buildAchievements(keyProjects) {
  const projectBySlug = new Map();
  for (const group of keyProjects) {
    for (const project of group.projects) {
      projectBySlug.set(project.slug, { company: group.company, project });
    }
  }

  const fromHighlight = (highlight) => {
    const entry = highlight.slug ? projectBySlug.get(highlight.slug) : null;
    const detail = highlight.detail || entry?.project.detail || null;
    return {
      id: highlight.id || highlight.slug,
      title: highlight.title || entry?.project.name || '',
      metric: highlight.metric,
      summary: highlight.summary,
      theme: highlight.theme,
      company: highlight.company || entry?.company || '',
      role: highlight.role || entry?.project.detail?.role || '',
      period: highlight.period || entry?.project.detail?.period || '',
      slug: highlight.slug || null,
      projectName: entry?.project.name || highlight.title || '',
      projectPage: Boolean(entry),
      tech: highlight.tech || entry?.project.tech || [],
      skills: highlight.skills || [],
      detail,
    };
  };

  const matchedHighlights = HIGHLIGHTS.filter(
    (highlight) => highlight.detail || (highlight.slug && projectBySlug.has(highlight.slug)),
  );
  const highlightSlugs = new Set(matchedHighlights.map((highlight) => highlight.slug).filter(Boolean));

  // Any project that gains an `impact` field in KEY_PROJECTS is picked up here.
  const fromProjectImpact = [...projectBySlug.entries()]
    .filter(([slug, { project }]) => project.impact && !highlightSlugs.has(slug))
    .map(([slug, { company, project }]) => ({
      id: slug,
      title: project.name,
      metric: project.impact,
      summary: project.description,
      theme: 'product-delivery',
      company,
      role: project.detail?.role || '',
      period: project.detail?.period || '',
      slug,
      projectName: project.name,
      projectPage: true,
      tech: project.tech || [],
      skills: [],
      detail: project.detail || null,
    }));

  return [...matchedHighlights.map(fromHighlight), ...fromProjectImpact];
}

export const ACHIEVEMENTS = buildAchievements(KEY_PROJECTS);

// Achievement → skill/notion graph edges.
export function buildAchievementSkillLinks(achievements) {
  const skillIds = new Set(ACHIEVEMENT_SKILLS.map((skill) => skill.id));
  const links = [];
  const seen = new Set();
  for (const achievement of achievements) {
    for (const skillId of achievement.skills || []) {
      if (!skillIds.has(skillId) || seen.has(`${achievement.id}|${skillId}`)) continue;
      seen.add(`${achievement.id}|${skillId}`);
      links.push({ achievement: achievement.id, skill: skillId });
    }
  }
  return links;
}

export const ACHIEVEMENT_SKILL_LINKS = buildAchievementSkillLinks(ACHIEVEMENTS);

// Company badges sit on the outer polyhedron vertices of the 3D graph. Names
// come from achievement metadata; logos and site links reuse the portfolio's
// BRANDS list (favicon URLs) where a matching brand exists.
// Old highlight copy used "EGC (Freelance)" while KEY_PROJECTS now uses "EGC";
// fold both spellings into one brand so the company badge never splits.
const COMPANY_NAME_ALIASES = { 'EGC (Freelance)': 'EGC' };
const COMPANY_BRAND_ALIASES = { 'EGC (Freelance)': 'EGC' };

// The EGC BRANDS entry points at a Railway staging URL whose favicon is a
// generic 16px globe, so EGC uses a monogram badge instead of a fake logo.
const COMPANY_LOGO_OVERRIDES = { EGC: null };

// Chronological order so the badges read as a career timeline around the shell.
const COMPANY_ORDER = [
  'Sixs',
  'Engage Hub',
  'Made Tech',
  'Sano Genetics',
  'BlackRock',
  'EGC',
  'Independent',
];

function companySlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function summarizeYears(periods) {
  const unique = [...new Set(periods.filter(Boolean))];
  if (unique.length === 0) return '';
  if (unique.length === 1) return unique[0];
  const years = unique
    .flatMap((period) => period.match(/\b\d{4}\b/g) || [])
    .map(Number);
  if (years.length === 0) return unique[0];
  const start = Math.min(...years);
  const end = Math.max(...years);
  return start === end ? `${start}` : `${start} – ${end}`;
}

export function buildAchievementCompanies(achievements) {
  const byName = new Map();
  for (const achievement of achievements) {
    if (!achievement.company) continue;
    const companyName = COMPANY_NAME_ALIASES[achievement.company] || achievement.company;
    let company = byName.get(companyName);
    if (!company) {
      company = {
        id: companySlug(companyName),
        name: companyName,
        achievements: [],
        roles: [],
        periods: [],
        themes: [],
      };
      byName.set(companyName, company);
    }
    company.achievements.push(achievement.id);
    if (achievement.role && !company.roles.includes(achievement.role)) company.roles.push(achievement.role);
    if (achievement.period && !company.periods.includes(achievement.period)) company.periods.push(achievement.period);
    if (achievement.theme && !company.themes.includes(achievement.theme)) company.themes.push(achievement.theme);
  }

  const order = new Map(COMPANY_ORDER.map((name, index) => [name, index]));
  return [...byName.values()]
    .sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99))
    .map((company) => {
      const brand = BRANDS.find(
        (item) => item.name === (COMPANY_BRAND_ALIASES[company.name] || company.name),
      ) || null;
      return {
        ...company,
        count: company.achievements.length,
        period: summarizeYears(company.periods),
        logo: company.name in COMPANY_LOGO_OVERRIDES
          ? COMPANY_LOGO_OVERRIDES[company.name]
          : brand?.logo || null,
        url: brand?.url || null,
      };
    });
}

export const ACHIEVEMENT_COMPANIES = buildAchievementCompanies(ACHIEVEMENTS);
export const ACHIEVEMENT_COMPANY_BY_NAME = new Map();
for (const company of ACHIEVEMENT_COMPANIES) {
  ACHIEVEMENT_COMPANY_BY_NAME.set(company.name, company);
  for (const [alias, target] of Object.entries(COMPANY_NAME_ALIASES)) {
    if (target === company.name) ACHIEVEMENT_COMPANY_BY_NAME.set(alias, company);
  }
}

// Hand-picked cross-theme connections.
const RELATED_PAIRS = [
  ['lpa-extractor', 'term-intelligence'],
  ['lpa-extractor', 'contact-profiles'],
  ['breadkit', 'appsec-quality-gates'],
  ['term-intelligence', 'contact-profiles'],
  ['egc', 'housing-repairs'],
  ['hackney-social-care', 'contact-profiles'],
  ['forensic-investigations', 'sharepoint-oauth-incident'],
  ['engineering-knowledge', 'breadkit'],
  ['bmo', 'productivity-os'],
  ['field-of-changes', 'egc'],
  ['av-installations', 'bus-lighting'],
  ['egc-fast-track', 'egc'],
  ['bio-pipeline', 'lpa-extractor'],
  ['dragon-platform', 'sixs-social-care'],
  ['dragon-platform', 'housing-repairs'],
  ['sixs-social-care', 'hackney-social-care'],
  ['quality-observability', 'appsec-quality-gates'],
  ['espoi', 'bmo'],
  ['espoi', 'av-installations'],
  ['quality-observability', 'contact-profiles'],
];

// Achievements that share at least this many skill/notion nodes are linked
// directly, giving every node a well-connected graph neighbourhood.
const SHARED_SKILL_THRESHOLD = 4;

// Achievement ↔ achievement links: curated pairs, highlights from the same
// project, and pairs that share enough skills/notions.
export function buildAchievementLinks(achievements) {
  const byId = new Map(achievements.map((achievement) => [achievement.id, achievement]));
  const seen = new Set();
  const links = [];

  const addPair = (a, b) => {
    if (!byId.has(a) || !byId.has(b) || a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push([a, b]);
  };

  for (const [a, b] of RELATED_PAIRS) addPair(a, b);

  const list = achievements;
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i];
      const b = list[j];
      if (a.slug && b.slug && a.slug === b.slug) addPair(a.id, b.id);
      const shared = (a.skills || []).filter((skill) => (b.skills || []).includes(skill)).length;
      if (shared >= SHARED_SKILL_THRESHOLD) addPair(a.id, b.id);
    }
  }

  return links;
}

export const ACHIEVEMENT_LINKS = buildAchievementLinks(ACHIEVEMENTS);

export const ACHIEVEMENT_GROUPS = ACHIEVEMENT_THEMES.map((theme) => ({
  ...theme,
  achievements: ACHIEVEMENTS.filter((achievement) => achievement.theme === theme.id),
}));
