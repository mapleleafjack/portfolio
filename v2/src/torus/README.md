# Torus Knot core

Parametric torus knot explorer for the portfolio galaxy: a (p, q) torus knot with field lines, lattice layers, particles and a draggable surface marker, presented with scientific presets (DNA, tokamak, solar corona, vortex ring, knotted light, galactic magnetism).

This folder is the shared core of the torus view: pure data, pure knot geometry and the explorer state. The scene (`src/components/three/torus/TorusKnot.js`), the React panels (`src/components/ui/Torus*Panel.jsx`) and the Node tests all import from here. It is laid out like `src/chingsphere/`.

## Commands

Run from `v2/` (Node.js 20.19+ or 22.12+):

| Command | What it does |
| --- | --- |
| `npm test` | Runs the torus state and geometry tests in `tests/`. |
| `npm run dev` | Starts the portfolio; the torus floats in the galaxy scene and opens at `/torus`. |
| `npm run build` | Production build of the portfolio site. |

## Architecture & data flow

Core paths are relative to `src/torus/`; the consumers live in `src/components/`.

```
data/presets.js ──► state/appState.js  (reducer + actions)
                          │
                 state/store.js (dispatch/subscribe)
                          │
                 state/selectors.js  (active preset, morph interpolation)
                      ┌───────┴───────────────┐
                      ▼                       ▼
  three/torus/torusStore.js        ui/Torus*Panel.jsx (via TorusContext)
  (singleton + page-load preset)          (React, useSyncExternalStore)
                      │
                      ▼
  three/torus/TorusKnot.js (Three.js scene, fed torusParams as props)

model/knot.js (pure geometry) ◄── TorusKnot.js and tests
```

### Rules (keep these true)

1. **`data/` and `model/` are pure.** No DOM, no React. `model/knot.js` only uses `three`'s math classes and runs in Node (the tests import it directly).
2. **`state/` is plain data + pure functions.**
   - `appReducer(state, action)` and `actions` are serialisable and React-free.
   - Editing a preset-defining parameter (`p`, `q`, `radius`, `tube`, `color`) clears `activePreset`; other parameters keep it.
   - `SYNC_ENGINE_PARAMS` echoes the engine's `p`/`q` back without clearing `activePreset` (and is a no-op when unchanged).
   - `RESET` and deselecting the active preset restore the page-load state — a random preset is picked once per page load by `torusStore.js`.
3. **React is a bridge, not the owner.** `src/context/TorusContext.jsx` subscribes with `useSyncExternalStore` and exposes the actions; panels stay React and receive `torusParams` as props.
4. **The Three.js scene receives parameters; it does not own presets.** `TorusKnot.js` rebuilds from the params it is given — preset and reset logic lives only in the reducer.

## File map

| File | Responsibility |
| --- | --- |
| `data/presets.js` | `DEFAULT_STATE`, `MORPH_PRESETS` (morph slider stops), `POLOIDAL_FLOW_COLOR` / `TOROIDAL_FLOW_COLOR` (shared flow colours) and the 6 scientific `PRESETS` (params + copy + legend). |
| `model/knot.js` | Pure geometry: centreline/surface points, surface normals, frames with arc-length interpolation, curvature samples. |
| `state/appState.js` | `ActionType`, `createInitialState`, `appReducer`, `pickRandomPresetIndex`, action creators. |
| `state/selectors.js` | `selectActivePreset`, `selectMorphPreset` (morph slider interpolation and label). |
| `state/store.js` | Minimal `createStore(reducer, initialState)` with `getState` / `dispatch` / `subscribe`. |
| `tests/state.test.js` | Reducer, selector, random-index and store tests. |
| `tests/knot.test.js` | Geometry tests: curve closure, tube radius, unit normals, monotonic frames, curvature. |

Renderer, scene constants and wiring live in the portfolio layer: `src/components/three/torus/TorusKnot.js` (Three.js object), `src/components/three/torus/sceneConfig.js` (orbit, scale and lattice constants), `src/components/three/torus/torusStore.js` (store singleton + page-load preset), `TorusKnotParticles.js`, `TorusKnotMarker.js`; panels in `src/components/ui/TorusControlsPanel.jsx` and `TorusInfoPanel.jsx`; `src/context/TorusContext.jsx` bridges the store into React.

## Change recipes

- **Add a preset**: append to `PRESETS` in `data/presets.js` (its index is the store's `activePreset`); add its `legend`/`realWorld` copy, and a `whyBox` entry keyed by `id` in `TorusInfoPanel.jsx`.
- **Add a morph stop**: append to `MORPH_PRESETS`; the slider interpolates between consecutive stops via `selectMorphPreset`.
- **Add a parameter**: add it to `DEFAULT_STATE` (and preset params where relevant), add the key to `PARAMS_KEYS` in `components/three/shared.js` so the scene detects changes, and read it in `TorusKnot.js`. Add it to `PRESET_KEYS` in `state/appState.js` if editing it should diverge from a preset.
- **Add an interaction**: add an `ActionType` + reducer case + `actions` entry in `state/appState.js`, derive anything needed in `state/selectors.js`, wire it through `TorusContext.jsx`, and add a reducer test.
