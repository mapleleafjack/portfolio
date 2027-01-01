// React overlay shown while Reality Pixel is in explore mode. The golden
// pendant loop lives in the Three.js scene; this overlay owns the back button,
// title and control hint. Styles live in src/styles/realityPixel.css, scoped
// under `.reality-ui`.

import '../../styles/realityPixel.css';

export default function RealityPixelUI({ onClose }) {
  return (
    <div className="reality-ui">
      <button type="button" className="reality-ui__back" onClick={onClose}>
        ← Back to Galaxy
      </button>

      <div className="reality-ui__title">
        <h1>Reality Pixel</h1>
        <p>Ten-pointed pendant · opening icosahedron · 20-second loop</p>
      </div>

      <footer className="reality-ui__hint">Drag to rotate · Scroll to zoom · Esc to exit</footer>
    </div>
  );
}
