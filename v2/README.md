# Portfolio — Vite + React + Three.js

Personal portfolio site built with React 18, Vite, Three.js, and Tailwind CSS.

## Structure

```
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
│   │   └── ChingSphereUI.jsx  # I Ching Sphere explore overlay
│   └── three/              # Three.js scene modules
│       ├── shared.js        # Colour & theme utilities
│       ├── torus/           # Torus knot scene object (core in src/torus)
│       ├── chingsphere/     # I Ching Sphere scene object (core in src/chingsphere)
│       ├── scene/           # Scene objects (cubes, saucer, etc.)
│       └── interaction/     # Hover, labels, zoom
├── styles/
│   └── chingSphere.css      # Scoped I Ching Sphere overlay styles
└── data/                   # Static data
    ├── index.js             # Portfolio content (projects, brands, etc.)
    └── colors.json          # Colour palette
```

The I Ching Sphere core lives in [`src/chingsphere/`](./src/chingsphere/README.md); the galaxy scene and the explore overlay import its pure model/state/adapters directly and the explore view opens at `/chingsphere` (click the floating sphere in the galaxy or follow the direct link). The torus knot core lives in [`src/torus/`](./src/torus/README.md) (presets, pure geometry, reducer/store; `TorusContext` bridges the store into React) and its explorer opens at `/torus`. The flying saucer cockpit is likewise addressable at `/flyingsaucer`.

## Scripts

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run preview` — Preview production build
- `npm run lint` — Lint with ESLint
- `npm test` — Run the chingsphere and torus core tests

## Site metadata

`index.html` carries the Open Graph / Twitter tags and a `__SITE_URL__` placeholder for
canonical, `og:url` and `og:image`. The `seo-meta` Vite plugin fills it from
`VITE_SITE_URL` (or Netlify's `URL` / `DEPLOY_PRIME_URL`) and, when an origin is known,
writes `sitemap.xml` and a `robots.txt` with the sitemap line into the build output.
Without an origin the URL-dependent tags are dropped at build time.

`ThreeBackground` and the route pages are `React.lazy` imports so text routes don't
download three.js. `prefers-reduced-motion: reduce` disables camera drift, the torus
auto-rotate, the ambient preview animation, the cursor trail and the rotating tagline.
