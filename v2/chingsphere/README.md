# I Ching Sphere

Interactive Three.js visualisation of the 64 I Ching hexagrams as a six-dimensional binary hypercube projected onto a sphere, inspired by Lothar Teikemeier's Ichingsphere and József Drasny's Yi-Globe.

The source is a plain-HTML app using ES modules and Three.js. Vite bundles it into a standalone static release. The core is deliberately split so it can be ported to React without rewriting the model, state, or Three.js scene.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs the project dependencies. |
| `npm run dev` | Starts the Vite development server on `http://127.0.0.1:5180`. |
| `npm run build` | Builds a standalone production bundle into `dist/`. |
| `npm test` | Runs all Node tests (`tests/`), including full specification validation. |

Run these commands from `v2/chingsphere/` using Node.js 20.19+ within version 20, or 22.12+. Open the app through a web server, not `file://` (ES modules require HTTP). The portfolio site renders the integrated I Ching Sphere view at `/chingsphere`; Netlify does not build this app separately.

## Architecture & data flow

```
src/data/trigrams.js ─┐
src/data/hexagrams.js ┴─► model/sphere.js ──► model/validation.js
                                │
                                ▼
                 state/appState.js  (reducer + actions)
                                │
                   state/store.js (dispatch/subscribe)
                                │
                 state/selectors.js  (view model + role map)
                        ┌───────┴────────┐
                        ▼                ▼
                view/scene.js      ui/{inspector,tooltip}.js
                (Three.js)         (plain DOM)
                        └───────┬────────┘
                                ▼
                         src/main.js (wiring)
```

### React-portability rules (keep these true)

1. **`src/data/` and `src/model/` are pure.** No DOM, no Three.js, no globals. They must run in Node (tests import them directly). All geometry and relationship logic lives here.
2. **`src/state/` is plain data + pure functions.**
   - `appReducer(state, action)` is a drop-in for React `useReducer`.
   - `actions` are serialisable action objects.
   - `selectViewModel(model, state)` / `selectRoles(vm)` are drop-in for `useMemo` selectors.
   - `store.js` is only a tiny observable wrapper; a React port replaces it with context/`useReducer`.
3. **`src/view/` and `src/ui/` are disposable adapters.** They receive `(vm, state)` and dispatch actions; they never mutate state or compute I Ching semantics.
   - React port: `main.js` → `<App>`; `view/scene.js` → `useEffect` wrapper calling `createSphereView` / `update` / `dispose`; `ui/*` render functions → components; `ui/dom.js` retired.
4. **`src/view/theme.js` is shared visual language** (colours, sizes, world scale) used by both Three.js and DOM UI. It is the only `view/` module the UI imports.
5. Vite bundles the release; the app itself uses no framework or CSS preprocessor.

## File map

| File | Responsibility |
| --- | --- |
| `index.html` | App shell, canvas + panel mount points. |
| `styles.css` | All UI styling (dark glass panels, glyph bars, tooltip, responsive rules). |
| `src/main.js` | Composition root: builds model/store/view/UI, wires dispatch, path playback timer, tooltip, Esc key. Exposes `window.__ichingSphere` for debugging. |
| `src/data/trigrams.js` | 8 trigrams (`lines` bottom→top), names, images, symbols, Chinese. |
| `src/data/hexagrams.js` | 64 King Wen definitions: `id`, English `name`, `chinese`, `lines` (bottom→top, `1`=yang). Everything else is derived. |
| `src/model/hexagrams.js` | Pure 6-bit algebra: key↔lines, flip, popcount, complement, reversal, nuclear, neighbours, permutations, shortest mutation paths, potential-path sub-cube. |
| `src/model/geometry.js` | Latitude/longitude rules, resultant vectors, conceptual & display coordinates, internal/equatorial placement tables, level metadata. |
| `src/model/sphere.js` | `createSphereModel()` — enriches definitions, resolves all relations, builds the 192 undirected mutation edges, levels, and exposes `pathsBetween` / `subcubeBetween` / `changedLines`. |
| `src/model/validation.js` | `validateSphere(model)` — 16 checks covering every spec validation item. Used by the test suite and exposed for console inspection. |
| `src/state/store.js` | Minimal `createStore(reducer, initialState)` with `getState` / `dispatch` / `subscribe`. |
| `src/state/appState.js` | State shape, `ActionType`, `createInitialState`, `appReducer`, action creators. |
| `src/state/selectors.js` | `selectViewModel` (selected/hovered/level/target/paths) and `selectRoles` (per-node highlight flags). |
| `src/view/theme.js` | `WORLD_RADIUS`, `NODE` sizes, `COLORS`, `LEVEL_COLORS` (CSS hex strings). |
| `src/view/textures.js` | Canvas → `CanvasTexture` generators: hexagram token, halo, label pill, line badge. |
| `src/view/orbitControls.js` | Shared OrbitControls feel (damping, rotate/zoom/auto-rotate speeds, pan disabled) used by the standalone view and the portfolio torus / sphere explorers. |
| `src/view/scene.js` | Three.js scene: guides, nodes, focus overlay (mutation beams + line badges, relation links, potential-path sub-cube, active path), hover overlay, pointer picking, OrbitControls, depth cue, resize/view offset. |
| `src/ui/dom.js` | `el()` helper and DOM hexagram glyph builders. |
| `src/ui/inspector.js` | Right-hand inspector: selected details / transform explorer / path player / prompt when nothing is selected. Includes in-place path-step patching during playback. |
| `src/ui/controls.js` | Left-hand panel: always-visible relationship legend and display toggles. |
| `src/ui/tooltip.js` | Cursor-following hover tooltip. |
| `tests/sphere.test.js` | Node tests for data completeness, geometry, edges, relations, paths, display separation, and all 16 validation checks. |
| `tests/state.test.js` | Node tests for reducer/selectors: selection reset, transform target, path orderings/playback, potential-path sub-cube, pick target, level focus, roles. |

## Conventions

### Lines, keys and naming (critical)

- `lines` strings and arrays are ordered **bottom → top**: index 0 = line 1 (bottom), index 5 = line 6 (top).
  `1` = Yang (solid), `0` = Yin (broken). Lower trigram = lines 1–3, upper trigram = lines 4–6.
- `key` is a 6-bit integer: **bit 0 = line 1**, bit 5 = line 6 (`key = Σ bit_i · 2^i`).
  The key is structural and **must never be confused with King Wen `id`**.
  - Mutation of line *i* (1-based) = `key ^ (1 << (i - 1))`.
  - Hamming distance / differing-line count = `popcount(keyA ^ keyB)`.
- Trigrams are derived by `TRIGRAM_BY_LINES` from lines 1–3 / 4–6; do not duplicate them in hexagram data.
- Chinese names use Traditional characters. The eight pure hexagrams use the names from the specification (`The Creative`, `The Receptive`, `Water`, `Fire`, `Thunder`, `Mountain`, `Wind`, `Lake`); other names are standard Wilhelm-style titles.

### Geometry (model units: unit sphere `R = 1`, Y up; view scales by `WORLD_RADIUS = 5`)

- **Latitude** = `(yangCount − 3) × 30°`. Levels (+90, +60, +30, 0, −30, −60, −90) hold 1·6·15·20·15·6·1 hexagrams.
- **Line directions** (in the horizontal XZ plane): line 1 → 0°, line 2 → 60°, line 3 → 120°, line 4 → 180°, line 5 → 240°, line 6 → 300°.
- **Longitude** = angle of the vector sum of the Yang lines' unit direction vectors. A zero vector sum (poles 1 & 2 plus the 8 internal hexagrams) has `longitudeDeg = null` and belongs on the central axis.
- **Spherical mapping**: `y = sin(lat)`, radius from axis `ρ = cos(lat)`, `x = ρ·cos(lon)`, `z = ρ·sin(lon)`.
- **Placement categories** (`hex.placement`):
  | Placement | Members | Conceptual position |
  | --- | --- | --- |
  | `north-pole` / `south-pole` | #1 / #2 | `(0, ±1, 0)` |
  | `internal-axis` | +30°: 30, 57, 58 · 0°: 63, 64 · −30°: 29, 51, 52 | `(0, sin(lat), 0)` — on axis, `ρ = 0` |
  | `inner-equator-ring` | primaries 41, 11, 32, 31, 12, 42 | equator, `ρ = 0.56`, longitude = resultant angle (0°, 60°, 120°, 180°, 240°, 300°) |
  | `outer-equator` | associated pairs (22,60), (18,54), (48,55), (47,56), (17,53), (21,59) | equator, `ρ = 1`, same longitude as their primary |
  | `surface` | all remaining 30 hexagrams | `ρ = cos(lat)` at resultant longitude |
- **Conceptual vs display coordinates.** Every hexagram has `conceptual` (exact spec position) and `display` (conceptual + small visual spread). Co-located hexagrams must stay individually visible/selectable; spreads must preserve antipodality of complements (validation checks both):
  - Internal axis: display ring `INTERNAL_RING_RADIUS = 0.14` with bearings

    | id | 30 | 57 | 58 | 29 | 51 | 52 | 63 | 64 |
    | --- | --- | --- | --- | --- | --- | --- | --- | --- |
    | angle | 90° | 210° | 330° | 270° | 30° | 150° | 0° | 180° |

    (complements are 180° apart; y stays at `sin(lat)`).
  - Outer-equator associated pairs: sort the pair by King Wen id; first gets `−9.5°`, second `+9.5°` tangential offset (keeps `ρ = 1`, `y = 0`, and maps complements onto complement offsets).
  - Primaries keep their inner-ring conceptual position unchanged.
- **Equatorial groups** (Ichingsphere-inspired arrangement):

  | Group | Primary (inner ring) | Associated (outer equator) | Angle |
  | --- | --- | --- | --- |
  | 1 | 41 | 22, 60 | 0° |
  | 2 | 11 | 18, 54 | 60° |
  | 3 | 32 | 48, 55 | 120° |
  | 4 | 31 | 47, 56 | 180° |
  | 5 | 12 | 17, 53 | 240° |
  | 6 | 42 | 21, 59 | 300° |

- **Relations** (`src/model/hexagrams.js`): complement = flip all 6 bits; reversed = reverse bit order; nuclear = new lines `[l2, l3, l4, l3, l4, l5]`; mutation = flip one line. `model.pathsBetween(a, b)` enumerates all `k!` shortest mutation orderings for `k` differing lines (720 max). `model.subcubeBetween(a, b)` returns the `k`-dimensional sub-cube those orderings explore: `2^k` states, `2^k − 2` distinct intermediate hexagrams and `k·2^(k−1)` single-line edges (k = 1 → 0 intermediates, 2 → 2, 3 → 6, 4 → 14, 5 → 30, 6 → 62).

### Visual encoding

| Meaning | Encoding |
| --- | --- |
| Node token | Dark disk with level-coloured rim and six bars (top = line 6). |
| Yin–Yang level | `LEVEL_COLORS[0..6]` blue → neutral → gold (pure Yin → balanced → pure Yang); latitude rings + highlight torus. |
| Single-line mutation | Cyan solid beams + numbered badge (`1`–`6`, the changed line); neighbour halo cyan. |
| Complementary | Magenta dashed straight line through the centre (antipodal). |
| Reversed | Green solid curved tube (radial bulge). |
| Nuclear | Yellow dotted curved line (sideways bulge). |
| Transformation target | Violet halo, violet beams, `L{n}` badges; traversed edges/nodes turn white. |
| Potential paths (multi-line) | The whole sub-cube is drawn in dim violet — every state and every single-line edge reachable from the changed lines — while the active ordering stays bright on top; intermediate halos appear for 2–4 changed lines. |
| Selected / hover / level | White halo (pulses) / light-blue halo / level-colour halo. |
| Depth cue | Far-side glyphs are dimmed each frame; highlighted roles stay ≥ 86% opacity. |

Relations use different colour **and** line style/shape so they stay distinguishable without colour perception. The legend (Relationship styles) and the Display toggles live in a persistent left-hand panel (`src/ui/controls.js`), independent of the right-hand inspector, so they stay visible whether or not a hexagram is selected.

### Interaction & state

- `state` fields: `selectedId`, `hoveredId`, `lineMask` (bits toggled relative to selection → target = `selected.key ^ lineMask`), `pathIndex`, `pathStep`, `pathPlaying`, `pickTarget`, `levelHover`, `levelLock`, `showAllEdges`, `showGuides`, `showLabels`, `autoRotate`, `inspectorMinimized`, `controlsMinimized`.
- **Selection** shows 6 mutation edges + complement/reverse/nuclear links + labels, and dims unrelated nodes. Hover previews edges only when nothing is selected.
- **Active transformation (1+ line changed):** the view switches to mutation-focus mode — only the path(s) of the transformation stay visible. Single-line mutation beams, relation links/labels and the optional all-edges network are hidden (level guides/rings and meridians remain, controlled by the Display toggle), as is the inspector’s relation section (the single-line mutations panel was removed). With 2+ lines the whole sub-cube of all orderings is drawn, with the active ordering highlighted on top; the path player still isolates and plays one ordering at a time.
- **2D / 3D switch** selects the original rotatable sphere or a flat globe diagram. Curved bands represent Yin–Yang levels; internal hexagrams and equatorial pairs form grouped clusters. Positions are spread for readability, so the diagram is schematic rather than an exact projection. Selection, transformations, and paths are shared between views. On desktop the diagram scrolls inside its panel; on mobile (≤ 780 px) it fits the viewport and supports pinch-zoom, drag-to-pan and `− / Fit / +` buttons.
- **Transform explorer**: six line buttons toggle bits in `lineMask`; target and paths are derived in the selector. The path player cycles orderings (`pathIndex`) and plays steps (`pathStep`, 720 ms interval in `main.js`). UI copy always states that orderings are equivalent with no implied chronological order.
- **Path to…** sets `pickTarget`; the next canvas click sets `lineMask = selected.key ^ clicked.key`.
- **Inspector rendering**: hover/level changes never rebuild the inspector. During playback only the path DOM (node/edge classes, status text, buttons) is patched in place so buttons remain clickable.
- **Minimizable panels**: the minimize button collapses the inspector into a single compact row showing an overview orb or selected hexagram glyph plus its title, and the controls panel into a “Legend & display” pill; tapping the row expands it again. On mobile (≤ 780 px) both start minimized so the sphere/diagram stays unobstructed.
- **Esc** order: cancel pick → clear selection → unlock level.
- Canvas view offset (`+79 px` when wide) shifts the sphere away from the inspector.

## Validation

`validateSphere(model)` returns 16 checks; `tests/sphere.test.js` asserts every one passes plus extra known-case tests, and the browser exposes the result on `window.__ichingSphere.validation` (no in-app panel). Check ids ↔ spec:

| Check id | Spec section | Invariant |
| --- | --- | --- |
| `king-wen` | 2, 11 | King Wen 1–64 unique |
| `binary-coverage` | 2, 11 | all 64 six-line keys present once |
| `mutation-edge-count` | 7, 11 | exactly 192 unique undirected edges |
| `mutation-degree` | 7, 11 | every hexagram has 6 distinct neighbours |
| `mutation-levels` | 7, 11 | every edge spans adjacent levels (ΔYang = 1) |
| `edge-line-number` | 7 | every edge stores its changed line 1–6 and flips it |
| `complement-antipodal` | 6, 8, 11 | complements antipodal in conceptual **and** display space |
| `poles` | 3, 11 | #1 north (+90°), #2 south (−90°) |
| `centre` | 5, 11 | #63, #64 at conceptual centre, separately selectable |
| `latitude-yang` | 3, 11 | latitude = (yang−3)·30°; counts 1·6·15·20·15·6·1 |
| `internal-set` | 5, 11 | 30·57·58 @ +30°; 63·64 @ 0°; 29·51·52 @ −30°; zero resultant |
| `equatorial-groups` | 6 | six groups share longitude; primaries inner ring; pairs outer equator |
| `independent-access` | 5, 11 | all 64 display points distinct; min separation ≥ 0.2 R |
| `relations` | 8 | complement/reversal/nuclear/mutation resolve for all 64 |
| `mutation-paths` | 7, 9 | all 4096 ordered pairs have `k!` valid shortest paths |
| `potential-paths` | 9 | every pair spans a valid `k`-dimensional sub-cube: `2^k` states, `2^k−2` intermediates, `k·2^(k−1)` single-line edges |

Rules for changing geometry: **never weaken a check** to make a layout change pass; adjust the spread tables so antipodality and separation still hold. Run `npm test` after any model/geometry/state change.

## Change recipes

- **Add or change a relation** (e.g. a new structural link):
  1. Add the pure key function in `src/model/hexagrams.js`.
  2. Resolve it on each hexagram in `src/model/sphere.js` (pass 2).
  3. Add a validation check in `src/model/validation.js` and a test in `tests/sphere.test.js`.
  4. Add a colour in `src/view/theme.js`, draw it in `rebuildFocus` in `src/view/scene.js`, include it in `selectRoles`/`updateNodes`, and add it to the legend / inspector in `src/ui/inspector.js`.
- **Tune visuals**: colours and sizes are in `src/view/theme.js`; panel styling in `styles.css`. Keep the five relation styles distinguishable by colour **and** dash/curve.
- **Add state or interaction**: extend `ActionType` + reducer + `actions` in `appState.js`, derive needed data in `selectors.js`, render in `ui/` and/or `ui/scene.js`, and add a reducer test in `tests/state.test.js`.
- **Port to React**: keep `data/`, `model/`, `state/appState.js`, `state/selectors.js` untouched. Create an `App` component reading `useReducer(appReducer, createInitialState())`; memoise `selectViewModel(model, state)`; wrap `createSphereView` in a `useEffect` with `useRef(canvas)`; convert `ui/inspector.js` and `ui/tooltip.js` into components; move `styles.css` alongside.

## Symbolic interpretation (kept in the UI/README, not encoded as hierarchy)

The geometry expresses polarity, balance and transformation. The vertical axis is the spectrum between pure Yin and pure Yang; horizontal planes collect configurations with the same Yin/Yang proportion; the central axis holds geometrically symmetric configurations; the equator holds equal 3/3 configurations. Positions express structural relationships only — no hierarchy, chronology, or positive/negative outcomes are implied.

## Known decisions / limitations

- The release bundles Three.js locally; it does not depend on a CDN or deployed `node_modules`.
- The arrangement uses the **Ichingsphere-inspired** equatorial layout (primaries on an inner ring, associated pairs on the outer equator) rather than the flat Yi-Globe layout.
- Cluster spreads are display-only; `conceptual` remains exact. The UI notes when a spread is applied.
- For transformations with multiple changed lines, every ordering is drawn together as the potential-path sub-cube (fading with `k`: 4 edges at k = 2, 192 at k = 6) and one ordering is highlighted as the active path at a time (all orderings reachable via Prev/Next; 720 for a full 6-line change). Every sub-cube state is highlighted, but active-path states keep strong halos while the rest use fainter halos and lower brightness (fading further for 5–6 changed lines, where every hexagram is an intermediate state). A single-line transformation shows only its one mutation edge and target, with the same secondary elements hidden.
- The validation result is not shown in the UI; the browser exposes `window.__ichingSphere = { model, store, validation, view, selectViewModel }` for console inspection.
