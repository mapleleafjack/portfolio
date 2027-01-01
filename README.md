# Portfolio — Vite + React + Three.js

Personal portfolio site built with React 18, Vite, Three.js, and Tailwind CSS.

## Structure

```
index.html              # Vite entry (meta tags, SEO placeholders)
netlify.toml            # Netlify build + SPA redirect
public/                 # Static files copied verbatim into the build
├── images/             # Brand assets, 3D logo model, OG card
├── music/              # Album audio — tracked with Git LFS (.gitattributes)
├── egc/, egcdemo/      # Static EGC review pages
├── poi/                # Poi controller design review app
├── models/             # glTF models
├── profile.md          # Extended professional profile for recruiters and AI tools
├── llms.txt            # AI-readable index of profile and portfolio resources
└── robots.txt
src/
├── main.jsx              # Entry point
├── App.jsx               # Root component (routing, state)
├── index.css             # Tailwind + CSS custom properties (theme tokens)
├── context/              # React contexts
│   ├── ThemeContext.jsx   # Dark/light/system theme
│   └── TorusContext.jsx   # React bridge over the torus store (useSyncExternalStore)
├── hooks/
│   ├── usePrefersReducedMotion.js  # prefers-reduced-motion media query
│   └── useThreeScene.js            # Three.js scene lifecycle hook
├── chingsphere/          # I Ching Sphere core (data, model, state, DOM adapters, tests)
├── torus/                # Torus knot core (presets, geometry, state, tests)
├── pages/                # Route-level page components (lazy-loaded)
│   ├── Home.jsx
│   ├── Work.jsx
│   ├── Project.jsx
│   ├── Creative.jsx
│   ├── About.jsx
│   ├── Album.jsx
│   └── NotFound.jsx      # Catch-all route
├── components/
│   ├── ThreeBackground.jsx  # 3D scene orchestrator
│   ├── ui/                  # UI overlays
│   │   ├── Nav.jsx
│   │   ├── CursorTrail.jsx
│   │   ├── ColorShift.jsx
│   │   ├── TorusInfoPanel.jsx
│   │   ├── TorusControlsPanel.jsx
│   │   ├── ChingSphereUI.jsx  # I Ching Sphere explore overlay
│   │   └── AchievementsUI.jsx # Achievements overlay (controls + detail card)
│   └── three/              # Three.js scene modules
│       ├── shared.js        # Colour & theme utilities
│       ├── torus/           # Torus knot scene object (core in src/torus)
│       ├── chingsphere/     # I Ching Sphere scene object (core in src/chingsphere)
│       ├── scene/           # Scene objects (cubes, saucer, slime, black hole, achievements)
│       ├── realitypixel/    # Reality Pixel field (galaxy scatter) + focused golden loop
│       └── interaction/     # Hover, labels, company badges, zoom
├── styles/
│   ├── chingSphere.css      # Scoped I Ching Sphere overlay styles
│   └── achievements.css     # Scoped Achievements overlay styles
├── utils/
│   └── webgl.js            # WebGL probe result + text-route detection
└── data/                   # Static data
    ├── index.js             # Portfolio content (projects, brands, etc.)
    ├── achievements.js      # Themes, companies, skills/notions and highlights (Obsidian vault + KEY_PROJECTS)
    └── colors.json          # Colour palette
```

The I Ching Sphere core lives in [`src/chingsphere/`](./src/chingsphere/README.md); the galaxy scene and the explore overlay import its pure model/state/adapters directly and the explore view opens at `/chingsphere` (click the floating sphere in the galaxy or use its top-nav dock icon). The torus knot core lives in [`src/torus/`](./src/torus/README.md) (presets, pure geometry, reducer/store; `TorusContext` bridges the store into React) and its explorer opens at `/torus`. The flying saucer cockpit is likewise addressable at `/flyingsaucer`. The I Ching Sphere, torus, flying saucer and Reality Pixel experiences are reachable from the icon-only dock in the second row of the top nav. A floating black hole in the galaxy bends the backdrop with a screen-space gravitational lens and ignites its accretion disk on hover. The Reality Pixel geometry is scattered through the galaxy background like the CubeField cubes — black-and-white wireframe icosahedra that spin and sway; when hovered they spin faster and tint toward the galaxy accent colour, just like the cubes. Clicking one (or the dock icon) focuses the camera at `/realitypixel`, where the golden pendant loops its full 20-second animation in order — the closed pendant opening into the icosahedron between two orbiting lights and folding shut again — with drag-to-orbit and scroll-to-zoom; Back or Esc returns to the galaxy.

The achievements mode at `/achievements` is an in-scene 3D knowledge graph: the tilted polyhedron preview (or the nav link) zooms into a graph distributed through 3D space inside a faceted icosahedron shell — a multidimensional polygon that reads distinctly from any orbit angle. Themes, achievements and skill/notion concepts are nodes in 3D volume; edges connect theme hubs to achievements, achievements to the skills/notions they use, and achievements to related work (curated pairs, shared-project highlights and shared skills/notions). A nested inner icosahedron and radial struts form the polyhedral grid, and each theme's constellation is wrapped in a 3D convex hull when focused. The remaining 7 polyhedron vertices carry large company logo badges (favicon logos reused from `BRANDS`) — the top of the visual hierarchy. Hovering or focusing a company traces its outcomes with tethers and opens a company card (period, role, themes, outcome list and site link); `CompanyBadgeLayer.js` renders the badges as accessible CSS2D buttons. Hover any node to trace its links, click a theme to focus its constellation, click a star for the extended detail card (or a link to the full project write-up where one exists); `Esc` steps back through detail → company → theme → galaxy. A Graph / Constellations switch swaps between an Obsidian-style 3D force-directed layout and a 3D star-chart layout of the same graph. The graph is built in `src/components/three/scene/AchievementGraph.js` from the deterministic layouts in `achievementGraphLayout.js`.

## Scripts

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run preview` — Preview production build
- `npm run lint` — Lint with ESLint
- `npm test` — Run the chingsphere, torus, achievements data, achievement graph layout and Reality Pixel playback tests

Requires Node.js 20.19+ or 22.12+ (`.nvmrc` pins 24, which Netlify builds also use via
`netlify.toml`). Album audio in `public/music/` is tracked with Git LFS (see `.gitattributes`) — run
`git lfs install` before cloning, otherwise the `.mp3` files arrive as pointer text.

## Site metadata

`index.html` carries the Open Graph / Twitter tags and a `__SITE_URL__` placeholder for
canonical, `og:url` and `og:image`. The `seo-meta` Vite plugin fills it from
`VITE_SITE_URL` (or Netlify's `URL` / `DEPLOY_PRIME_URL`) and, when an origin is known,
writes `sitemap.xml` and a `robots.txt` with the sitemap line into the build output.
Without an origin the URL-dependent tags are dropped at build time.

`ThreeBackground` and the route pages are `React.lazy` imports so text routes don't
download three.js. `prefers-reduced-motion: reduce` disables camera drift, the torus
auto-rotate, the ambient preview animation, the cursor trail and the rotating tagline.

Browsers without WebGL (or with JavaScript disabled) get the static fallback markup
embedded in `index.html` instead of a blank page. The inline probe runs before first
paint; text routes (`/work`, `/about`, `/creative`) still boot React without the 3D
scene, and `src/utils/webgl.js` reads the probe result for the React tree.

For AI tools and recruiters there are two static public files: `public/profile.md`
(**Extended Professional Profile**) and `public/llms.txt` (**AI Resource Index**).
They are linked from the page head, the static fallback, and the Work / About pages.
Vite dev/preview and Netlify serve both as inline `text/plain; charset=utf-8` so they
open directly instead of downloading or falling back to the SPA shell.
