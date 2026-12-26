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
│   └── TorusContext.jsx   # Torus knot explorer state
├── hooks/
│   └── useThreeScene.js   # Three.js scene lifecycle hook
├── pages/                # Route-level page components
│   ├── Home.jsx
│   ├── Work.jsx
│   ├── Project.jsx
│   ├── Creative.jsx
│   ├── About.jsx
│   └── Album.jsx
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
│       ├── torus/           # Torus knot explorer
│       ├── chingsphere/     # I Ching Sphere scene object (model/state from ../chingsphere)
│       ├── scene/           # Scene objects (cubes, saucer, etc.)
│       └── interaction/     # Hover, labels, zoom
├── styles/
│   └── chingSphere.css      # Scoped I Ching Sphere overlay styles
└── data/                   # Static data
    ├── index.js             # Portfolio content (projects, brands, etc.)
    └── colors.json          # Colour palette
```

The standalone I Ching Sphere app lives in [`chingsphere/`](../chingsphere/README.md); the portfolio imports its pure model/state/adapters directly and ships its built release under `public/chingsphere/`.

## Scripts

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run preview` — Preview production build
- `npm run lint` — Lint with ESLint
