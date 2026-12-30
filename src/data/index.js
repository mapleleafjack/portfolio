export const FEATURED_PROJECTS = [
  {
    name: 'Vision LED Poi',
    category: 'Creative',
    year: '2023–25',
    description: 'Custom hardware/software performance prop with motion-reactive LEDs.',
    url: 'https://www.instagram.com/jackmusajo',
  },
  {
    name: 'SlimeChan',
    category: 'Creative',
    year: '2025',
    description: 'LLM-powered interactive slime colony — each slime has its own personality.',
    url: 'https://www.slimechan.xyz/',
  },
  {
    name: 'DnaVST',
    category: 'Creative',
    year: '2025',
    description: 'Audio-responsive DNA visualisation — real-time 3D helix VST plugin built with C++ and JUCE.',
    url: 'https://github.com/mapleleafjack/DnaVST',
  },
];

export const ROTATING_PHRASES = [
  'building tools',
  'building interfaces',
  'building creative systems',
  'building hardware experiments',
  'building playful systems',
  'building LED props',
  'building AI workflows',
  'building developer tools',
  'building productivity systems',
  'building audio plugins',
];

const brandLogo = (domain) =>
  `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

export const BRANDS = [
  { name: 'BlackRock', url: 'https://www.blackrock.com/', logo: brandLogo('blackrock.com') },
  { name: 'Made Tech', url: 'https://www.madetech.com/', logo: brandLogo('madetech.com') },
  { name: 'Sano Genetics', url: 'https://www.sanogenetics.com/', logo: brandLogo('sanogenetics.com') },
  { name: 'Engage Hub', url: 'https://www.engagehub.com/', logo: brandLogo('engagehub.com') },
  { name: 'Sixs', url: 'https://sixs.it/', logo: brandLogo('sixs.it') },
  { name: 'Gov.UK', url: 'https://www.gov.uk/', logo: brandLogo('gov.uk') },
  { name: 'Hackney Council', url: 'https://hackney.gov.uk/', logo: brandLogo('hackney.gov.uk') },
  { name: 'Camden Council', url: 'https://www.camden.gov.uk/', logo: brandLogo('camden.gov.uk') },
  { name: 'Bank of Ireland', url: 'https://www.bankofireland.com/', logo: brandLogo('bankofireland.com') },
  { name: 'Hermes / Evri', url: 'https://www.evri.com/', logo: brandLogo('evri.com') },
  { name: 'EGC', url: 'https://egccore-production.up.railway.app/', logo: brandLogo('egccore-production.up.railway.app') },
];

export const KEY_PROJECTS = [
  {
    company: 'BlackRock',
    clients: ['BlackRock'],
    projects: [
      {
        name: 'LPA Extractor',
        slug: 'lpa-extractor',
        legacySlugs: ['ai-document-extraction'],
        tech: ['Python', 'LLM', 'RAG', 'Kubernetes'],
        description: 'RAG-chain extraction of economic terms from Limited Partnership Agreements',
        impact: '6h → 1h per LPA',
        detail: {
          subtitle: 'BlackRock / Preqin — AI-Assisted Extraction for Limited Partnership Agreements',
          role: 'Senior Software Engineer',
          period: 'Dec 2024 – Jun 2026',
          focus: 'Applied AI Engineer',
          overview: 'Limited Partnership Agreements are dense legal contracts that lawyers reviewed by hand to extract economic terms — management fees, carried interest, waterfalls. I built a RAG-chain extraction pipeline that takes an LPA from upload to a structured, reviewable term sheet in about an hour instead of six.',
          metrics: [
            { value: '6h → 1h', label: 'manual review per LPA' },
            { value: '≈83%', label: 'less time per document' },
            { value: '9 events', label: 'instrumented in Heap analytics' },
          ],
          diagram: {
            caption: 'Documents land in S3, chunks and extracted terms live in Postgres, and a RAG chain feeds the LLM on the way to the lawyer review UI. The service ran on Kubernetes with TeamCity CI/CD.',
            columns: [
              {
                label: 'Input',
                nodes: [{ id: 'lpa', title: 'LPA document', sub: 'PDF · hundreds of pages', tone: 'accent' }],
              },
              {
                label: 'Ingestion & retrieval',
                nodes: [
                  { id: 's3', title: 'S3 bucket', sub: 'document storage' },
                  { id: 'chunks', title: 'Chunk & store', sub: 'section chunks · Postgres' },
                  { id: 'rag', title: 'RAG chain', sub: 'retrieves relevant sections' },
                  { id: 'llm', title: 'LLM extraction', sub: 'structured economic terms', tone: 'accent' },
                ],
              },
              {
                label: 'Review',
                nodes: [
                  { id: 'review', title: 'Lawyer review UI', sub: 'provenance · edit · autosave', tone: 'accent' },
                  { id: 'export', title: 'CSV export', sub: 'finished term sheet' },
                ],
              },
              {
                label: 'Telemetry',
                nodes: [{ id: 'heap', title: 'Heap analytics', sub: '9 UX events tracked' }],
              },
            ],
            edges: [
              { from: 'lpa', to: 's3' },
              { from: 's3', to: 'chunks' },
              { from: 'chunks', to: 'rag' },
              { from: 'rag', to: 'llm' },
              { from: 'llm', to: 'review' },
              { from: 'review', to: 'export' },
              { from: 'review', to: 'heap', dashed: true },
            ],
          },
          sections: [
            {
              title: 'The Problem',
              content: "A Limited Partnership Agreement defines the economics of a private-markets fund — management fees, carried interest, waterfalls and the related terms that sit inside hundreds of pages of legal prose. Lawyers were spending roughly six hours per agreement locating those terms and copying them into a structured comparison. The process was slow, expensive, and did not scale with the volume of agreements the team needed to review.",
            },
            {
              title: 'What I Built',
              content: "I delivered the LPA Extractor end to end — frontend, backend, testing infrastructure and monitoring. A document is uploaded to an S3 bucket and split into section-sized chunks stored in Postgres. When a term is requested, a RAG chain retrieves the relevant sections and passes them to an LLM that returns structured term data. The React and TypeScript review UI shows each extracted value next to the source chunk, so a lawyer can verify the evidence, edit or autosave the value, and export the finished sheet to CSV. I also instrumented the user journey with Heap analytics — nine events from category clicks to chunk selection and CSV export — to see where reviewers stalled.",
            },
            {
              title: 'Key Technical Decisions',
              items: [
                'Chunk-level provenance: every extracted term points back to the section it came from, so reviewers check the model against the document instead of trusting it blindly.',
                'Retrieval before generation: the RAG chain narrows hundreds of pages to the relevant sections before the LLM sees them, keeping prompts small and answers grounded.',
                'Human in the loop by default: the LLM drafts, the lawyer edits and decides; autosave keeps every change without a submit button.',
                'Telemetry from day one: Heap events on category, term, chunk and export steps turned UX guesses into evidence.',
                'Existing platform rails: Kubernetes with TeamCity CI/CD, S3 for document storage and Postgres for chunks and extracted terms.',
              ],
            },
            {
              title: 'Results & Impact',
              content: "Extraction time fell from about six hours to about one hour per LPA — an 83% reduction — and the tool became part of the legal team's standard workflow rather than a side experiment. Telemetry showed where reviewers actually spent their time, and the review UI earned trust because every number pointed back to the paragraph it came from.",
            },
            {
              title: 'What I Took Forward',
              content: 'The hard part was not calling an LLM; it was building the product around it — ingestion, retrieval boundaries, structured output, provenance, review and measurement. Prompt and retrieval quality mattered, but so did the reliability work: tests, monitoring, and a review flow that made errors cheap to catch. The next step I would push on is a golden evaluation set with automatic regression scoring for extracted fields, so model and retrieval changes can be measured like any other change.',
            },
          ],
        },
      },
      {
        name: 'Financial Data Analysis Platform',
        slug: 'financial-analysis',
        tech: ['React', 'Python', 'GraphQL', 'Snowflake'],
        description: 'Financial analysis product replacing a PowerBI prototype',
        detail: {
          subtitle: 'BlackRock — Financial Data Analysis Platform',
          role: 'Senior Software Engineer',
          period: 'Dec 2024 – Jun 2026',
          overview: 'Migrated an internal financial analysis prototype into a production web platform for end users.',
          sections: [
            {
              title: 'What I Built',
              content: 'Delivered a React frontend, GraphQL data layer and Snowflake-backed queries, with filter controls and chart components for financial datasets.',
            },
            {
              title: 'Architecture',
              items: [
                'React frontend → GraphQL API → Snowflake data layer',
                'Module Federation for integration into the main platform',
                'Documented the data flow and handed over remaining work with full context',
              ],
            },
          ],
        },
      },
      {
        name: 'Contact Profile System',
        slug: 'contact-profiles',
        tech: ['React', 'Python', 'GraphQL', 'Module Federation'],
        description: 'Cross-MFE contact profiles across 6+ services in three languages',
        impact: '6+ services · 2 contact DBs',
        detail: {
          subtitle: 'BlackRock / Preqin — Distributed Contact Profile System',
          role: 'Senior Software Engineer',
          period: 'Dec 2024 – Jun 2026',
          focus: 'Distributed Systems / Backend',
          overview: 'Preqin keeps contacts in two unrelated systems — firm contacts in MongoDB, Company Intelligence key contacts in a PostgreSQL core_data schema — with no shared identifier. I owned the profile experience across micro-frontends and six-plus services in Python, TypeScript and C#/.NET, from the cross-MFE drawer to production incidents and security triage.',
          metrics: [
            { value: '6+ services', label: 'across Python, TypeScript and C#/.NET' },
            { value: '2 databases', label: 'contact systems with no shared identifier' },
            { value: '17+', label: 'documented cross-system investigations' },
            { value: '~3,300', label: 'contacts recovered in the OAuth expiry incident' },
          ],
          diagram: {
            caption: 'The Service Providers MFE and legacy neo-web share one self-contained drawer through Module Federation. sp-data-provider exposes the GraphQL contract over hexagonal packages and fans out to the upstream contact services and their stores.',
            columns: [
              {
                label: 'Micro-frontends',
                nodes: [
                  { id: 'spmfe', title: 'Service Providers MFE', sub: 'Contacts tab · React + TS', tone: 'accent' },
                  { id: 'neoweb', title: 'preqin-neo-web', sub: 'legacy MFE' },
                  { id: 'drawer', title: 'Contact Profile Drawer', sub: 'Module Federation', tone: 'accent' },
                ],
              },
              {
                label: 'GraphQL',
                nodes: [{ id: 'spdata', title: 'sp-data-provider', sub: 'Strawberry · hexagonal packages', tone: 'accent' }],
              },
              {
                label: 'Upstream services & data',
                nodes: [
                  { id: 'profile', title: 'Profile API → MongoDB', sub: 'firm contacts · deals' },
                  { id: 'contactdata', title: 'preqin-pro-contactdata', sub: '.NET · PostgreSQL · flags' },
                  { id: 'ci', title: 'CI Key Contacts API', sub: '.NET · PostgreSQL core_data' },
                  { id: 'warehouse', title: 'Snowflake + SharePoint', sub: 'terms · files · flags' },
                ],
              },
            ],
            edges: [
              { from: 'neoweb', to: 'drawer' },
              { from: 'drawer', to: 'spdata' },
              { from: 'spmfe', to: 'spdata' },
              { from: 'spdata', to: 'profile' },
              { from: 'spdata', to: 'contactdata' },
              { from: 'spdata', to: 'ci' },
              { from: 'spdata', to: 'warehouse' },
            ],
          },
          sections: [
            {
              title: 'The Problem',
              content: 'The two contact systems have different APIs, databases and ID schemes. Passing one system\'s contactId to the other returns a 404 or, worse, a different person. Multiple React micro-frontends needed a single profile experience without duplicating data, and the privacy rules differed: firm contacts were filtered server-side into displayEmail and displayTelephone, while CI contacts returned raw fields plus hide flags that the consumer had to enforce.',
            },
            {
              title: 'What I Built',
              content: 'I owned the contact profile surface end to end across the micro-frontends and services. In sp-data-provider (FastAPI, Strawberry GraphQL, hexagonal feature packages) I worked on contacts, contact_profile, contact_updates, saved_search and shared_filters. On the frontend I delivered the cross-MFE Contact Profile Drawer exposed through Module Federation and consumed by both the modern Service Providers MFE and the legacy preqin-neo-web, plus filters, saved searches and the Business Development Dashboard. The .NET services preqin-pro-contactdata and preqin-portfolio-company-profile supplied contact data and CI key contacts. I also ran a three-day spike for CI profile drawers: mapped the data gaps, compared privacy enforcement, estimated the new resolver and drawer by layer, and recommended a self-contained CI drawer with its own GraphQL query.',
            },
            {
              title: 'Key Technical Decisions',
              items: [
                'Self-contained cross-MFE component: the drawer fetches its own GraphQL data and is exported via Module Federation, so consuming apps pass only contactId, firmId and firmType.',
                'Server-side privacy enforcement: firm-contact email and phone are pre-filtered by the API; for CI contacts the resolver must apply hideEmail and hideTelephone before returning data. An upstream API bug was documented rather than worked around in the UI.',
                'Hexagonal feature packages: contacts, contact_profile, contact_updates, saved_search and shared_filters each own their ports and adapters, keeping REST, MongoDB, PostgreSQL and Snowflake details behind the domain.',
                'Server-side ordering and filtering: key-contact priority, last-name and first-name sorting and visibility rules are applied in sp-data-provider, not reimplemented by each frontend.',
                'Investigations are deliverables: every cross-service issue ends with a written diagnostic path, evidence and next actions — not just a fix.',
              ],
            },
            {
              title: 'Reliability & Incidents',
              content: 'The most visible incident was a SharePoint OAuth expiry that left roughly 3,300 contacts stuck. I traced it to expired Azure AD secrets, coordinated credential rotation across five environments and wrote the token-renewal runbook now used for the routine 180-day rotation. Other investigations found the SharePoint 255-character path limit behind a flagging sync failure, traced a Contacts tab issue from MFE to GraphQL to Profile API to MongoDB, and documented how toast notifications share a singleton across four repositories via Module Federation. I led triage of five AI-flagged AppSec findings in the .NET contact API — including an IDOR — and submitted fixes for the confirmed issues.',
            },
            {
              title: 'Quality & Knowledge',
              content: 'I onboarded preqin-pro-contactdata onto Terraform-defined application pipelines with SonarQube quality gates on pull requests, designed a five-scenario end-to-end test plan for the flagged-contact sync flow (which caught two bugs before release) and improved test coverage with MyPy strict typing. I published 12+ operational guides and 4+ architecture docs, including Contact Data Sources, Contacts Ordering Logic, the MongoDB Firm Type and Visibility Model, Portfolio Company Data Architecture and the cross-MFE Toast Notifications write-up.',
            },
          ],
        },
      },
      {
        name: 'AI Dev Workflows',
        slug: 'ai-dev-workflows',
        tech: ['Node.js', 'AI/LLM', 'MCP', 'REST APIs'],
        description: 'BreadKit workspace, Atlassian MCP integration and 8+ reusable workflows',
        impact: '8+ reusable workflows',
        detail: {
          subtitle: 'BlackRock / Preqin — AI-Assisted Development Framework',
          role: 'Senior Software Engineer',
          period: 'Dec 2024 – Jun 2026',
          focus: 'Agentic AI / MCP',
          overview: 'Our engineers worked in Jira, Bitbucket, Confluence and TeamCity, while BlackRock\'s internal AI development framework assumed Azure DevOps. I adapted it for the team: a shared workspace and module, eight reusable workflows, and an Atlassian integration that evolved from a from-scratch MCP server to a single-binary CLI.',
          metrics: [
            { value: '8+', label: 'reusable AI workflows published' },
            { value: '4 systems', label: 'Jira, Confluence, Bitbucket and TeamCity' },
            { value: '113 → 1', label: 'Python MCP packages replaced by one acli binary' },
          ],
          diagram: {
            caption: 'BreadKit exports prompts, rules and personas into the IDE as slash workflows; each workflow talks to an adapter (Atlassian MCP, later acli, Bitbucket REST, TeamCity API) that reaches the underlying system.',
            columns: [
              {
                label: 'Engineer',
                nodes: [{ id: 'ide', title: 'Windsurf / Copilot', sub: 'with BreadKit workspace', tone: 'accent' }],
              },
              {
                label: '8+ reusable workflows',
                nodes: [
                  { id: 'tickets', title: 'Ticket & doc reader', sub: 'Jira · Confluence' },
                  { id: 'prs', title: 'PR & pipeline reader', sub: 'Bitbucket diffs + builds' },
                  { id: 'deploy', title: 'Deploy automation', sub: 'TeamCity branch → deploy' },
                  { id: 'notes', title: 'PR review + notes saver', sub: 'Python-stack review' },
                ],
              },
              {
                label: 'Adapters & systems',
                nodes: [
                  { id: 'atlassian', title: 'Atlassian MCP → acli', sub: 'Jira + Confluence access', tone: 'accent' },
                  { id: 'bitbucket', title: 'Bitbucket REST API', sub: 'PRs · diffs · pipelines' },
                  { id: 'teamcity', title: 'TeamCity API', sub: 'build + deploy control' },
                  { id: 'obsidian', title: 'Obsidian vault', sub: 'investigation notes' },
                ],
              },
            ],
            edges: [
              { from: 'ide', to: 'tickets' },
              { from: 'ide', to: 'prs' },
              { from: 'ide', to: 'deploy' },
              { from: 'ide', to: 'notes' },
              { from: 'tickets', to: 'atlassian' },
              { from: 'prs', to: 'bitbucket' },
              { from: 'deploy', to: 'teamcity' },
              { from: 'notes', to: 'obsidian' },
            ],
          },
          sections: [
            {
              title: 'The Problem',
              content: 'Engineers lost time switching between tools to read a ticket, review a PR, find a pipeline or deploy a branch. Every AI workflow was also rebuilt per developer: prompts, rules and personas lived in personal notes instead of a shared, versioned place. The team needed an agentic toolchain that matched its real stack and could be contributed to by anyone.',
            },
            {
              title: 'What I Built',
              content: "I created the Preqin BreadKit workspace and a shared module that adapted BlackRock's AI development framework to Jira, Bitbucket, Confluence and TeamCity, then published eight reusable slash workflows: a Jira ticket reader, a Confluence page reader, a Bitbucket PR/diff/pipeline reader, MFE and container deploy automation through the TeamCity API, a PR reviewer tailored to the Python stack, an investigation saver and an objectives filler. The Atlassian integration started as an MCP server built from scratch — I wired the Jira and Confluence tools, debugged stdio transport and packaged setup inside the module. I later replaced it with Atlassian's official acli binary for Jira and the Confluence REST API, keeping the same workflow interface while trading a 113-package Python server for one binary with instant startup. Bitbucket and TeamCity stayed on direct REST calls, where no MCP equivalent was needed.",
            },
            {
              title: 'Key Technical Decisions',
              items: [
                'One workflow interface, swappable adapters: slash commands call the same interface whether the backend is MCP, acli or curl, so changing transport never changed how engineers worked.',
                'Share through git, not a wiki: workflows, rules and personas live in a shared repo published as a BreadKit module with a PR-based contribution process; the central BlackRock repo stays read-only.',
                'Workspace-level install: one BreadKit setup serves every repository instead of installing it in each project.',
                'MCP is not sacred: when cold-start cost, transport buffering and a Python dependency chain outweighed the benefits, the adapter moved to a single Go binary.',
                'Document the path: setup, workspace and contribution guides plus the MCP architecture write-up were published to Confluence.',
              ],
            },
            {
              title: 'Results & Impact',
              content: 'Eight reusable workflows, four integrated systems — Jira, Confluence, Bitbucket and TeamCity — and a shared module the team could contribute to. Routine sequences such as picking up a ticket, reading a PR diff, finding a build or deploying a branch became one prompt. The setup and contribution docs reduced onboarding to cloning one workspace repository, and three reusable commands were published to the shared Preqin module.',
            },
            {
              title: 'What I Took Forward',
              content: 'An agentic workflow is only as useful as the tools it can call reliably. MCP is a good contract for tool calls, but transport details, startup cost and packaging decide whether people use it every day; a simpler adapter beat a more pure one. Treating prompts, rules and personas as versioned code with owners and contribution rules is what let the workflows outlive a single developer. That unglamorous layer — deterministic tool output, explicit instructions, low-friction contribution — is what turns an AI demo into team tooling.',
            },
          ],
        },
      },
    ],
  },
  {
    company: 'Made Tech',
    clients: ['Made Tech', 'Gov.UK', 'Hackney Council', 'Camden Council'],
    projects: [
      {
        name: 'Housing Repairs SaaS',
        slug: 'housing-repairs',
        tech: ['Next.js', 'Python', 'GOV.UK'],
        description: 'First SaaS product for local councils',
        detail: {
          subtitle: 'Made Tech — GOV.UK Housing Repairs Platform',
          role: 'Senior Full-Stack Engineer',
          period: 'Apr 2021 – Aug 2023',
          overview: 'Built and launched the company\'s first SaaS product — a housing repairs system for local councils that removed the barrier between service suppliers and council house tenants.',
          sections: [
            {
              title: 'The Problem',
              content: 'Council house tenants needing repairs had to navigate bureaucratic processes to get connected with service suppliers. The system was slow, opaque, and different for every council. Made Tech saw an opportunity to build a reusable SaaS product that could be deployed across multiple councils.',
            },
            {
              title: 'What I Built',
              content: 'Led the development of the GOV.UK Housing Repairs system — a full-stack application following GOV.UK design standards. The platform streamlined the entire repair request flow: tenants submit requests, the system routes them to appropriate suppliers, and both parties can track progress. Built as a genuinely reusable SaaS product, not a one-off council project.',
            },
            {
              title: 'Team Leadership',
              content: 'Managed a team of junior engineers — delegated tasks based on individual expertise, ensured efficient project delivery, and provided mentorship for professional growth. Actively participated in R&D technology discussions and authored extensive test suites across frontend and backend.',
            },
          ],
        },
      },
      {
        name: 'Hackney Social Care',
        slug: 'hackney-social-care',
        tech: ['React', '.NET', 'PostgreSQL'],
        description: 'Rebuilt critical public service after cyberattack',
        detail: {
          subtitle: 'Made Tech — Hackney Council Social Care System',
          role: 'Senior Full-Stack Engineer',
          period: 'Apr 2021 – Aug 2023',
          overview: 'Hackney Council suffered a cyberattack that took down their Social Care service — a critical system that real people depend on. I was part of the squad that restored it from backups, rewriting the application that supported it.',
          sections: [
            {
              title: 'The Situation',
              content: 'A cyberattack knocked out Hackney Council\'s Social Care service entirely. This wasn\'t an internal tool — it was a system that vulnerable people relied on for care coordination. The council needed it restored as quickly as possible, but the original codebase was compromised.',
            },
            {
              title: 'What I Did',
              content: 'Joined the recovery squad and helped rebuild the application from backups. This meant understanding the original system\'s data model and business logic from whatever was recoverable, then rewriting the application to restore full service. The new system was built with React and .NET backed by PostgreSQL.',
            },
            {
              title: 'Impact',
              content: 'Restored a critical public service that real people depended on. The rebuilt system was more robust than the original, with proper test coverage and modern architecture.',
            },
          ],
        },
      },
    ],
  },
  {
    company: 'Engage Hub',
    clients: ['Engage Hub', 'Bank of Ireland', 'Hermes / Evri'],
    projects: [
      {
        name: 'Dragon Platform',
        slug: 'dragon-platform',
        tech: ['JavaScript', 'Java', 'REST APIs'],
        description: 'Enterprise comms automation for Bank of Ireland, Hermes, and others',
        detail: {
          subtitle: 'Engage Hub — Enterprise Communication Automation',
          role: 'Frontend Engineer',
          period: 'Jan 2017 – Apr 2021',
          overview: 'Dragon was Engage Hub\'s core product — a communication automation platform used by enterprise clients like Bank of Ireland and Hermes (now Evri) to streamline communications between services and end users.',
          sections: [
            {
              title: 'What the Platform Did',
              content: 'Dragon made communications streamlined between services and end users. For Bank of Ireland, that meant automated communications for password resets and bank statements. For Hermes, it meant keeping users updated on parcel status. The platform handled the templating, routing, and delivery of these communications at scale.',
            },
            {
              title: 'What I Built',
              items: [
                'Email drag-and-drop designer for Bank of Ireland communications',
                'Account permissions management system for loading different parts of the application per user role',
                'White-labelling engine for branding the application to be sold to different clients',
                'Phone payment system and system notification framework',
                'Rewrote the internal component library to follow new designs',
              ],
            },
            {
              title: 'Impact',
              content: 'The platform served multiple enterprise clients simultaneously, each with their own branding and permission structure. The white-labelling engine I built was key to making the product commercially viable across different organisations.',
            },
          ],
        },
      },
    ],
  },
  {
    company: 'Sano Genetics',
    clients: ['Sano Genetics'],
    projects: [
      {
        name: 'Bio Pipeline Automation',
        slug: 'bio-pipeline',
        tech: ['Python', 'AWS', 'NextFlow', 'Terraform'],
        description: 'Automated cloud workflows for bioengineering research',
        detail: {
          subtitle: 'Sano Genetics — Bioengineering Platform & Pipelines',
          role: 'Backend / Bio Engineer',
          period: 'Aug 2023 – Oct 2024',
          overview: 'Sano Genetics is a biotech company working with genetic research. I expanded their application backend and built the synchronisation infrastructure that connected lab results to bio pipelines — replacing local scripts with automated cloud workflows.',
          sections: [
            {
              title: 'The Problem',
              content: 'Bio engineers were running analysis pipelines locally — downloading results from analysis companies, running scripts on their machines, and uploading outputs manually. This was error-prone, didn\'t scale, and created no audit trail of what ran and when.',
            },
            {
              title: 'What I Built',
              items: [
                'Synchronisation scripts ensuring data flow between lab results and bio pipelines, triggered automatically via AWS bucket events',
                'NextFlow pipeline integration — lab results uploaded by analysis companies trigger cloud-hosted pipelines instead of local scripts',
                'Expanded the application backend supporting bioengineering projects, genetic research, and logistical operations',
                'GitHub Actions workflows to automate code quality checks and trigger synchronisation scripts',
                'Infrastructure expansion and optimisation using Terraform',
              ],
            },
            {
              title: 'Impact',
              content: 'Bio engineers stopped running local scripts and instead had their pipelines hosted on NextFlow, triggered automatically via AWS when results were uploaded. The backend gave users access to data from analysis of their DNA samples through a proper application rather than ad-hoc queries.',
            },
          ],
        },
      },
    ],
  },
  {
    company: 'Sixs',
    clients: ['Sixs'],
    projects: [
      {
        name: 'Social Care System',
        slug: 'sixs-social-care',
        tech: ['Java', 'Vaadin', 'Android', 'NFC'],
        description: 'Full management system for social care cooperatives',
        detail: {
          subtitle: 'Sixs — Social Care Management Platform',
          role: 'Software Engineer',
          period: 'Aug 2014 – Jan 2017',
          overview: 'Built and maintained a complete Social Care management solution used by cooperatives for accountancy and employee management — my first professional engineering role.',
          sections: [
            {
              title: 'What I Built',
              items: [
                'Core Social Care solution for accountancy purposes using Java/Vaadin',
                'Companion apps for Android and Windows Phone, published on their respective app stores',
                'NFC tag integration for time-tracking — employees tap to clock in/out',
                'APIs connecting the mobile apps to the main platform',
              ],
            },
            {
              title: 'What I Learned',
              content: 'This was where I cut my teeth as a professional engineer. I learned to ship real software that people depend on — from designing APIs to publishing mobile apps to handling customer support. The NFC time-tracking integration was my first taste of hardware-software integration, which became a lasting interest.',
            },
          ],
        },
      },
    ],
  },
  {
    company: 'EGC',
    clients: ['EGC'],
    projects: [
      {
        name: 'EGC Core',
        slug: 'egc',
        tech: ['FastAPI', 'PostgreSQL', 'React 19', 'Docker'],
        description: 'Comic grading platform — barcode intake, grading, review and print exports',
        impact: '12,757 records migrated',
        url: 'https://egccore-production.up.railway.app/',
        detail: {
          subtitle: 'EGC (European Grading Company) — Comic Book Grading Platform',
          role: 'Sole Developer (Contractor)',
          period: 'Jun 2026 – Nov 2026',
          liveUrl: 'https://egccore-production.up.railway.app/',
          focus: 'Senior Backend Engineer / Contractor',
          overview: 'EGC grades comic books for collectors and dealers — intake, identification, grading, quality review, invoicing. The operation ran on spreadsheets. I designed and built the backend-heavy platform that replaced them: FastAPI, PostgreSQL and a React 19 SPA, with a barcode-driven intake flow and an auditable lifecycle from first scan to print export.',
          metrics: [
            { value: '12,757', label: 'ODS records migrated from five sheets' },
            { value: '951', label: 'pytest tests, plus Playwright E2E specs' },
            { value: '10 tables · 23 migrations', label: 'PostgreSQL schema' },
            { value: '11/11', label: 'real barcodes resolved by the scanner POC' },
          ],
          diagram: {
            caption: 'One FastAPI service owns the grading lifecycle: the React 19 SPA talks to 46 REST endpoints, PostgreSQL stores the ten-table schema, and barcode lookups fan out to Metron, GCD and GoCollect. Deployed as a single Docker image on Railway.',
            columns: [
              {
                label: 'Operators',
                nodes: [
                  { id: 'intake', title: 'Barcode intake', sub: 'UPC · ISBN · ISSN', tone: 'accent' },
                  { id: 'grading', title: 'Grading form', sub: 'voto · quality · label' },
                  { id: 'review', title: 'Supervisor review', sub: 'queue · validation' },
                  { id: 'output', title: 'Print & label export', sub: 'four sheet types' },
                ],
              },
              {
                label: 'FastAPI backend',
                nodes: [
                  { id: 'api', title: 'REST API', sub: '46 endpoints · 8 routers', tone: 'accent' },
                  { id: 'services', title: 'Services & repositories', sub: 'domain rules · SQL' },
                  { id: 'ingest', title: 'ODS ingestion', sub: 'clean → review → load' },
                ],
              },
              {
                label: 'Data',
                nodes: [
                  { id: 'cache', title: 'Barcode cache', sub: 'provider responses' },
                  { id: 'audit', title: 'Audit log', sub: 'every write tracked' },
                  { id: 'pg', title: 'PostgreSQL', sub: '10 tables · 23 migrations', tone: 'accent' },
                ],
              },
              {
                label: 'Providers',
                nodes: [
                  { id: 'metron', title: 'Metron', sub: 'primary issue source' },
                  { id: 'gcd', title: 'GCD', sub: 'second reading' },
                  { id: 'gocollect', title: 'GoCollect', sub: 'cover credits + date' },
                ],
              },
            ],
            edges: [
              { from: 'intake', to: 'grading' },
              { from: 'grading', to: 'review' },
              { from: 'review', to: 'output' },
              { from: 'intake', to: 'api' },
              { from: 'api', to: 'services' },
              { from: 'services', to: 'pg' },
              { from: 'services', to: 'audit', dashed: true },
              { from: 'services', to: 'cache' },
              { from: 'ingest', to: 'pg', dashed: true },
              { from: 'cache', to: 'metron' },
              { from: 'cache', to: 'gcd' },
              { from: 'cache', to: 'gocollect' },
            ],
          },
          sections: [
            {
              title: 'The Problem',
              content: 'Around 300–350 new comics arrived every month, each entered by hand across several sheets. The operations lead spent most of his time on keyboard entry and copy-paste between intake, grading, quality review and invoicing. There was no single source of truth, no audit trail, and errors compounded silently. The company needed a backend that mirrored how it actually worked — not a generic CRUD app.',
            },
            {
              title: 'What I Built',
              content: 'A full-stack platform covering the grading lifecycle. The FastAPI backend exposes 46 endpoints across eight routers and is organised around the real domain — titolo, copia, progressivo, voto — with PostgreSQL as the system of record: a ten-table schema grown through 23 Alembic migrations, an audit log on every write, CHECK constraints for the business rules, JWT authentication and a users table with admin and operator roles. The React 19 and TypeScript SPA gives operators a focused interface: barcode-driven intake, structured grading forms, review flags for copies that need a second look, and print-batch exports across four sheet types. An ingestion pipeline cleans, reviews and loads the old spreadsheets into Postgres; it migrated 12,757 records from five ODS sheets, skipped 5,268 empty rows, fixed around 1,382 page-quality labels, merged 56 duplicate titles and classified 2,220 signatures. The whole stack ships as one Docker image on Railway, with migrations on boot and a daily production-to-staging sync job that restores a dump in a single transaction.',
            },
            {
              title: 'Key Technical Decisions',
              items: [
                "Domain-first modelling: the schema speaks the client's language (titolo, copia, progressivo, voto) and encodes rules as database constraints, soft deletes and audit triggers rather than scattering them across handlers.",
                'Search stays in PostgreSQL: unified ILIKE across five fields with a five-level relevance rank and GIN trigram indexes — no separate search service to operate.',
                'Barcode lookup as a waterfall, not a single source: deterministic parsing of 17-digit UPC and EAN-5 codes, Metron as primary source, GCD and GoCollect as second readings, an operator as the final arbiter, and every confirmation cached.',
                'Ambiguity is shown, never silently resolved: the UI presents competing readings field by field and writes only after an explicit choice.',
                'Spec-first delivery: ten reference docs, eight module plans, a decision log and a glossary were written before the build and used as the delivery contract.',
                'Quality gates: 951 pytest tests on an isolated test database, Playwright end-to-end specs covering barcode, batch, catalogue, copy and search flows, plus ruff and strict TypeScript checks in pre-commit.',
              ],
            },
            {
              title: 'Results & Impact',
              content: 'The company now tracks every comic from intake to print export in one auditable system. The migration preserved 12,757 spreadsheet records. A barcode scanner proof of concept resolved 11 of 11 real comic barcodes across US UPC+5, manga ISBN, Italian ISSN and indie ISBN formats, with a local index of 1.6 million issues answering in under 10ms once warm; it became a €3,500 phased proposal inside a €4,000 four-module programme. The operations lead no longer types every new comic by hand.',
            },
            {
              title: 'What I Took Forward',
              content: 'The biggest leverage came from writing the domain down before writing code — the same glossary and decision log became the contract with the client, the schema and the test plan. The hardest part was data quality: spreadsheet history contained duplicates, blank rows and inconsistent labels, so ingestion had to surface anomalies for review instead of normalising them silently. Barcode data is ambiguous by nature — supplement codes are physically separated, variant digits vary by publisher, providers rate-limit — which is why every detection is treated as a hint confirmed by an operator.',
            },
          ],
        },
      },
    ],
  },
];

export const SKILLS = {
  Languages: ['Python', 'JavaScript / TypeScript', 'C#', 'C++', 'Java'],
  Frameworks: ['React', 'FastAPI', 'GraphQL (Strawberry)', '.NET', 'Next.js', 'Module Federation', 'Redux Toolkit', 'Rsbuild', 'JUCE'],
  Infrastructure: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'PostgreSQL', 'Supabase', 'MongoDB', 'Snowflake', 'Elasticsearch', 'TeamCity', 'NextFlow'],
  Practices: ['Hexagonal Architecture', 'Domain-Driven Design', 'RESTful APIs', 'CI/CD', 'Code Reviews', 'ETL Pipelines', 'MCP (Model Context Protocol)'],
  'AI & Automation': ['RAG Pipelines', 'LLM Integration', 'MCP Integration', 'AI Workflow Automation', 'Prompt Engineering', 'OpenAI API'],
  Hardware: ['Arduino / ESP32', 'PCB Design (EasyEDA)', 'SMD Assembly', 'Addressable LEDs', 'Sensors & Gyroscopes'],
  Other: ['Barcode Recognition', 'Lab Automation', 'Android', 'Linux', 'VST / Audio Plugins'],
};

export const SIDE_PROJECTS = [
  {
    name: 'EsPoi — LED Poi',
    url: 'https://github.com/mapleleafjack/EsPoi',
    github: 'https://github.com/mapleleafjack/EsPoi',
    description: 'Custom ESP32 LED juggling prop with gyro-reactive effects, BLE control, and POV animation',
  },
  {
    name: 'SlimeChan',
    url: 'https://www.slimechan.xyz/',
    github: 'https://github.com/mapleleafjack/slime-chan',
    description: 'LLM-powered interactive slime colony — each slime has its own personality',
  },
  {
    name: 'Glypho',
    url: 'https://www.glypho.xyz/',
    description: 'Creative web experiment exploring generative art and typography',
  },
  {
    name: 'BMO',
    url: 'https://github.com/mapleleafjack/BMO',
    github: 'https://github.com/mapleleafjack/BMO',
    description: 'Autonomous AI companion — ESP32 hardware with OLED display, GPT agent loop, Spotify control, RAG knowledge base, TTS, and macOS menu bar app',
  },
  {
    name: 'Obsidian Productivity OS',
    description: 'Developer productivity system — live Jira/Bitbucket/TeamCity dashboard, automated daily logging via AI, objective tracking and 7+ custom AI workflows',
  },
  {
    name: 'DnaVST',
    url: 'https://github.com/mapleleafjack/DnaVST',
    github: 'https://github.com/mapleleafjack/DnaVST',
    description: 'Audio-responsive DNA visualisation VST plugin — real-time 3D helix reacting to audio input, built with C++ and JUCE',
  },
  {
    name: 'Torus Knot — Lattice Field',
    url: '/torus/',
    description: 'Interactive 3D torus knot explorer — curvature-colored geometry, field lines, flowing particles, and physics presets from fusion reactors to DNA supercoiling',
  },
];

export const ALBUMS = [
  {
    title: 'The Cloud',
    artist: 'Jack Sonagli',
    tracks: [
      { title: 'Digesting the Forbidden Fruit', src: '/music/TheCloud/Jack Sonagli - The Cloud - 01 Digesting the Forbidden Fruit.mp3' },
      { title: 'Tunnel Vision', src: '/music/TheCloud/Jack Sonagli - The Cloud - 02 Tunnel Vision.mp3' },
      { title: 'r̴̂͜i̴̗̊t̶̮͈́͠u̶̞̓͒a̶̳͖͝l̸͍͎̃', src: encodeURI('/music/TheCloud/Jack Sonagli - The Cloud - 03 r̴̂͜i̴̗̊t̶̮͈́͠u̶̞̓͒a̶̳͖͝l̸͍͎̃ (ft Psyranga).mp3') },
      { title: 'Reaching the Peak', src: '/music/TheCloud/Jack Sonagli - The Cloud - 04 Reaching the Peak.mp3' },
      { title: 'Sea of Clouds', src: '/music/TheCloud/Jack Sonagli - The Cloud - 05 Sea of Clouds.mp3' },
      { title: 'Jack Sonagli', src: encodeURI('/music/TheCloud/Jack Sonagli - The Cloud - 06 Jack Sonagli (ft The Bad Fucoz & mr M.D.).mp3') },
    ],
  },
  {
    title: 'Remixed',
    artist: 'Bob Warley and the Haters',
    tracks: [
      { title: 'Anti-Bob RMX', src: '/music/Remixed/Jack Sonagli - Remixed - 01 Anti-Bob RMX.mp3' },
      { title: 'Guerra & Odio RMX', src: encodeURI('/music/Remixed/Jack Sonagli - Remixed - 02 Guerra & Odio RMX.mp3') },
      { title: 'Tumorasta RMX', src: '/music/Remixed/Jack Sonagli - Remixed - 03 Tumorasta RMX.mp3' },
      { title: 'Papi Poliziotto RMX', src: '/music/Remixed/Jack Sonagli - Remixed - 04 Papi Poliziotto RMX.mp3' },
      { title: 'Bob Warley Iz My Friend RMX', src: '/music/Remixed/Jack Sonagli - Remixed - 05 Bob Warley Iz My Friend RMX.mp3' },
    ],
  },
  {
    title: 'OctoBits and Pieces',
    artist: 'Jack Sonagli',
    tracks: [
      { title: 'Bipolar Daydreams', src: encodeURI('/music/OctoBits and Pieces/bipolar-daydreams.mp3') },
      { title: 'Fungal Solutions', src: encodeURI('/music/OctoBits and Pieces/fungal-solutions.mp3') },
      { title: 'Il Signore e la Mia Salvezza', src: encodeURI('/music/OctoBits and Pieces/il-signore-e-la-mia-salvezza.mp3') },
      { title: 'Knight of the Round', src: encodeURI('/music/OctoBits and Pieces/knight-of-the-round.mp3') },
      { title: 'Seaside Tentacles Jam', src: encodeURI('/music/OctoBits and Pieces/seaside-tentacles-jam.mp3') },
      { title: 'The End', src: encodeURI('/music/OctoBits and Pieces/the-end.mp3') },
      { title: 'Tres Fucoz y un Poncho', src: encodeURI('/music/OctoBits and Pieces/tres-fucoz-y-un-poncho.mp3') },
      { title: 'Waltz with the Monster', src: encodeURI('/music/OctoBits and Pieces/waltz-with-the-monster.mp3') },
      { title: 'Watch Me Now', src: encodeURI('/music/OctoBits and Pieces/watch-me-now.mp3') },
    ],
  },
];

export const HARDWARE_ITEMS = [
  'Custom PCB design and SMD assembly (EasyEDA, 0603 packages)',
  'ESP32 / Arduino microcontroller programming',
  'Addressable LEDs and reactive lighting systems (APA102)',
  'Gyroscopes, PIR sensors, audio-reactive installations',
  'BLE wireless control and OTA firmware updates',
  'Raspberry Pi for AV and generative audio',
  'OLED displays and companion robots',
  'VST audio plugin development with JUCE (C++)',
];

export const PRINCIPLES = [
  { title: 'Deep Work Over Busy Work', text: 'I do my best thinking in long, uninterrupted blocks. I protect focus time and batch context switches deliberately.' },
  { title: 'Written Over Verbal', text: 'My clearest thinking is written. I prefer async communication — it gives space for considered responses.' },
  { title: 'Context Before Action', text: 'Give me the "what" and "why" upfront and I\'ll move fast. Without context, I spiral into assumptions.' },
  { title: 'Scope Over Deadlines', text: 'I work best when I understand the boundaries of a task. "Do X within Y" beats open-ended ambiguity.' },
  { title: 'Build to Ship', text: 'Bias toward action. Working version first, refinement second. I\'d rather show something real than present a plan.' },
  { title: 'Feedback as Dialogue', text: '"Have you considered…" lands better than "this is wrong." Reasoning helps me learn; correction alone doesn\'t.' },
];

export const STRENGTHS = [
  { title: 'Forensic Debugging', text: 'I thrive on the clue → hypothesis → test → result loop, tracing issues across services and data layers and documenting clear root causes.' },
  { title: 'Cross-Stack Fluency', text: 'I routinely trace data across frontend, API, database and warehouse layers without treating any language or system as a boundary.' },
  { title: 'Rapid Prototyping', text: 'I default to building. A working prototype surfaces problems faster than a spec ever will.' },
  { title: 'Knowledge Externalisation', text: 'I turn investigation findings and team practices into reusable guides, checklists and code-review patterns.' },
];

export const TRANSVERSAL_SKILLS = [
  { title: 'Developer Experience Engineering', text: 'I identify friction in engineering workflows and build tools to remove it — deploy automation, AI workflows, PR checklists, local testing guides. I think about the developer as a user.' },
  { title: 'Toil Elimination', text: 'When I encounter a manual process, I build a tool. TeamCity deploys became slash commands. Jira ticket reading became an MCP integration. Daily note management became an automated dashboard.' },
  { title: 'Stakeholder Translation', text: 'I turn engineering complexity into decision frameworks — data gap comparison tables, effort estimates, clear recommendations. Technical writing that non-technical readers can act on.' },
  { title: 'Process Codification', text: 'I take informal team practices and codify them into explicit, referenceable standards — PR checklists, team ways of working, code review lessons with examples and anti-patterns.' },
  { title: 'Migration-Aware Architecture', text: 'I hold both current-state and target-state simultaneously. Build what\'s right for today\'s delivery while documenting the migration path to the target architecture.' },
  { title: 'Cognitive Workflow Design', text: 'I design productivity systems around how people actually work — externalising working memory, automating admin and reducing unnecessary cognitive overhead.' },
];

export const COLLABORATION = [
  { title: 'Respect Flow State', text: 'If I\'m locked in, an async message beats a tap on the shoulder. I\'ll get to it.' },
  { title: 'Explicit Scope', text: '"30 minutes max" or "take your time" — either works. Without it, everything feels equally urgent.' },
  { title: 'Written Follow-ups', text: 'After meetings, I prefer written summaries. It\'s how I process and retain decisions.' },
  { title: 'Constructive Framing', text: 'I respond best to collaborative critique. Walk me through the reasoning, not just the verdict.' },
];
