export function isTextRoute(pathname = '/') {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return /^\/(?:work|about|creative)(?:\/|$)/.test(clean);
}

// The inline probe in index.html runs before first paint so the static
// fallback can be shown immediately. Re-probe only if that script didn't run.
export function isWebGLAvailable() {
  if (typeof window === 'undefined') return true;
  if (typeof window.__WEBGL_AVAILABLE__ === 'boolean') {
    return window.__WEBGL_AVAILABLE__;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = window.WebGLRenderingContext
      && (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
    window.__WEBGL_AVAILABLE__ = Boolean(gl);
    return window.__WEBGL_AVAILABLE__;
  } catch {
    window.__WEBGL_AVAILABLE__ = false;
    return false;
  }
}
